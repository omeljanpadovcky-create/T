import unittest
from unittest.mock import patch

from bot import (
    VacancyLinkParser,
    job_identity_keys,
    normalize_job_url,
    score_job,
    send_job_card,
    is_delivery_qualified,
    summarize_vacancy_description,
    vacancy_salary,
    has_advertised_salary,
)


def sample_job(**overrides):
    job = {
        "title": "Junior 3D Artist",
        "company": "Studio",
        "location": "Remote — Worldwide",
        "url": "https://example.com/jobs/junior-3d-artist",
        "description": "Create Blender game assets. English A2/B1 is acceptable.",
        "salary": "$1200/month",
        "tags": ["Blender", "3D modeling"],
        "source": "Test",
        "remote": True,
    }
    job.update(overrides)
    return job



class VacancyDeduplicationTests(unittest.TestCase):
    def test_normalizes_tracking_parameters_and_trailing_slash(self):
        self.assertEqual(
            normalize_job_url("https://www.example.com/jobs/123/?utm_source=linkedin#apply"),
            "https://example.com/jobs/123"
        )

    def test_same_title_and_company_with_different_urls_are_distinct_vacancies(self):
        first = sample_job(url="https://site-a.com/job/1")
        second = sample_job(url="https://site-b.com/jobs/999")
        self.assertFalse(job_identity_keys(first) & job_identity_keys(second))

    def test_same_canonical_url_deduplicates_tracking_variants(self):
        first = sample_job(url="https://www.example.com/jobs/123?utm_source=one")
        second = sample_job(url="https://example.com/jobs/123/?utm_source=two#apply")
        self.assertTrue(job_identity_keys(first) & job_identity_keys(second))

class JobFilterTests(unittest.TestCase):
    def test_accepts_remote_role_with_a2_english(self):
        score, reason = score_job(sample_job())
        self.assertGreaterEqual(score, 80, reason)

    def test_english_requirement_does_not_exclude_role(self):
        score, reason = score_job(sample_job(
            description="Fluent English required. Create Blender game assets."
        ))
        self.assertGreaterEqual(score, 80, reason)

    def test_accepts_senior_experience_requirements(self):
        score, reason = score_job(sample_job(
            title="Senior 3D Artist",
            description="Requires 7+ years of professional experience with Blender, 3D modeling and game-ready assets."
        ))
        self.assertGreaterEqual(score, 80, reason)

    def test_rejects_roles_restricted_to_the_united_states(self):
        score, reason = score_job(sample_job(
            location="Remote",
            description="Remote role. Candidates must be located in the United States."
        ))
        self.assertEqual(score, 0)
        self.assertIn("Geography excludes", reason)

    def test_rejects_generic_graphic_designer_without_target_art_evidence(self):
        score, reason = score_job(sample_job(
            title="Graphic Designer",
            description="Create social media banners and marketing layouts in Photoshop."
        ))
        self.assertEqual(score, 0)
        self.assertEqual(reason, "Excluded role")

    def test_rejects_unpaid_roles(self):
        score, reason = score_job(sample_job(description="Unpaid volunteer position."))
        self.assertEqual(score, 0)
        self.assertIn("Unpaid", reason)

    def test_keeps_lower_scoring_remote_target_role_and_delivers_it(self):
        score, reason = score_job(sample_job(
            title="3D Artist",
            location="Remote Worldwide",
            description="Simple 3D work.",
            tags=[]
        ))
        self.assertGreater(score, 0)
        self.assertLess(score, 80)
        self.assertIn("lower relevance", reason)
        self.assertTrue(is_delivery_qualified(score))


    def test_all_positive_scores_are_delivery_qualified(self):
        self.assertFalse(is_delivery_qualified(0))
        self.assertTrue(is_delivery_qualified(1))
        self.assertTrue(is_delivery_qualified(60))
        self.assertTrue(is_delivery_qualified(79))
        self.assertTrue(is_delivery_qualified(80))
        self.assertTrue(is_delivery_qualified(100))
        self.assertFalse(is_delivery_qualified(101))


class VacancyCardTests(unittest.TestCase):
    def test_sender_rejects_only_zero_score_without_telegram_call(self):
        for score in (0,):
            job = {
                "score": score, "title": "3D Artist", "company": "Studio",
                "location": "Remote Worldwide", "url": "https://example.com/job",
                "description": "Blender game assets", "source": "Test",
            }
            with patch("bot.summarize_vacancy_description", return_value="Summary"), patch(
                "bot.send_telegram"
            ) as send:
                with self.assertRaises(ValueError):
                    send_job_card(job, "test")
            self.assertEqual(send.call_count, 0)

    def test_sender_allows_lower_positive_scores(self):
        for score in (1, 60, 79, 80, 100):
            job = {
                "score": score, "title": "3D Artist", "company": "Studio",
                "location": "Remote Worldwide", "url": "https://example.com/job",
                "description": "3D game assets", "source": "Test", "salary": "$1200/month",
            }
            with patch("bot.summarize_vacancy_description", return_value="Summary"), patch(
                "bot.send_telegram"
            ) as send:
                send_job_card(job, "test")
            self.assertEqual(send.call_count, 1)


    def test_card_sends_simple_vacancy_alert_without_buttons(self):
        job = {
            "id": "abc123", "title": "Junior 3D Artist", "company": "Example Studio",
            "location": "Remote · Worldwide", "url": "https://example.com/jobs/junior-3d-artist",
            "description": "Blender and game-ready assets", "source": "Test", "score": 90, "salary": "$1200/month",
            "reason": "3D Artist"
        }
        with patch("bot.summarize_vacancy_description", return_value="Summary"), patch(
            "bot.send_telegram"
        ) as send:
            result = send_job_card(job, "abc123")
        self.assertEqual(result, send.return_value)
        self.assertEqual(send.call_count, 1)
        self.assertEqual(len(send.call_args.args), 1)
        self.assertIn("Junior 3D Artist", send.call_args.args[0])
        self.assertIn("Відкрити вакансію", send.call_args.args[0])
        self.assertNotIn("reply_markup", send.call_args.kwargs)

    def test_salary_uses_only_advertised_value(self):
        self.assertIn("$1200", vacancy_salary(sample_job()))
        self.assertIn("$1500", vacancy_salary(sample_job(salary="$1500/month")))
        self.assertEqual(vacancy_salary(sample_job(salary="", description="Create Blender assets")), "Не вказано")

    def test_missing_salary_is_not_delivery_eligible(self):
        self.assertTrue(has_advertised_salary(sample_job()))
        self.assertFalse(has_advertised_salary(sample_job(salary="", description="Create Blender assets")))

    def test_sender_rejects_vacancy_without_advertised_salary(self):
        job = {
            "score": 90, "title": "3D Artist", "company": "Studio",
            "location": "Remote Worldwide", "url": "https://example.com/job",
            "description": "Create Blender game assets.", "salary": ""
        }
        with patch("bot.send_telegram") as send:
            with self.assertRaisesRegex(ValueError, "no explicitly advertised salary"):
                send_job_card(job, "test")
        self.assertEqual(send.call_count, 0)


class DescriptionSummaryTests(unittest.TestCase):
    def test_local_fallback_returns_two_sentences(self):
        description = (
            "The artist creates game-ready Blender assets. "
            "The role requires experience with UV mapping and texturing. "
            "The job is fully remote and paid monthly."
        )
        with patch.dict("os.environ", {"APINEX_API_KEY": ""}):
            summary = summarize_vacancy_description(description)
        self.assertGreaterEqual(summary.count("."), 2)
        self.assertIn("Blender", summary)


class VacancyParserTests(unittest.TestCase):
    def test_extracts_dou_public_vacancy_links(self):
        parser = VacancyLinkParser("DOU")
        parser.feed('<a class="vt" href="/vacancies/12345/">Junior 3D Artist</a>')
        self.assertEqual(parser.links[0]["title"], "Junior 3D Artist")

    def test_extracts_djinni_public_vacancy_links(self):
        parser = VacancyLinkParser("Djinni")
        parser.feed('<a href="/jobs/123456-3d-artist/">3D Artist</a>')
        self.assertEqual(parser.links[0]["title"], "3D Artist")

    def test_extracts_workua_public_vacancy_links(self):
        parser = VacancyLinkParser("Work.ua")
        parser.feed('<a href="/jobs/123456/">Junior 3D Artist</a>')
        self.assertEqual(parser.links[0]["url"], "/jobs/123456/")

    def test_extracts_robotaua_public_vacancy_links(self):
        parser = VacancyLinkParser("Robota.ua")
        parser.feed('<a href="/company123/vacancy456/">3D Artist</a>')
        self.assertEqual(parser.links[0]["title"], "3D Artist")

    def test_extracts_linkedin_public_vacancy_links(self):
        parser = VacancyLinkParser("LinkedIn")
        parser.feed('<a href="/jobs/view/123456/">3D Artist</a>')
        self.assertEqual(parser.links[0]["title"], "3D Artist")


if __name__ == "__main__":
    unittest.main()