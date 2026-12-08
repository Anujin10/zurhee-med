"""Ажиллуулах: cd backend && python -m pytest -q  (эсвэл python -m unittest)"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from pydantic import ValidationError  # noqa: E402

from app import advice, indicators, ml_model, safety  # noqa: E402
from app.schemas import PredictRequest  # noqa: E402

OK = dict(age=45, gender="male", height=175, weight=82, ap_hi=132, ap_lo=82,
          cholesterol=2, gluc=1, smoke=False, alco=False, active=True)


class Safety(unittest.TestCase):
    def test_emergency(self):
        for q in ["Цээжээр хүчтэй өвдвөл яах вэ?", "Гэнэт ухаан алдвал яах вэ", "Нэг талаар гэнэт сулраад байна"]:
            self.assertEqual(safety.classify(q)[0], "emergency", q)

    def test_info_question_not_emergency(self):
        self.assertIsNone(safety.classify("Харвалтын анхааруулах шинж тэмдэг юу вэ?")[0])

    def test_medication(self):
        for q in ["Даралтын эмээ өөрөө зогсоож болох уу?", "Эмчилгээний тунг өөрчилж болох уу?"]:
            self.assertEqual(safety.classify(q)[0], "medication", q)


class Advice(unittest.TestCase):
    def test_grounded(self):
        r = advice.answer_question("Давсны хэрэглээний талаар тайлбарла")
        self.assertIn(r.mode, ("extractive_rag", "gemini_rag"))
        self.assertTrue(r.sources)

    def test_unknown(self):
        self.assertEqual(advice.answer_question("Нэг аяга кофе хэдэн калоритай вэ?").mode, "no_info")


class Predict(unittest.TestCase):
    def test_validation(self):
        with self.assertRaises(ValidationError):
            PredictRequest(**{**OK, "ap_hi": 80, "ap_lo": 90})
        with self.assertRaises(ValidationError):
            PredictRequest(**{**OK, "age": 5})

    def test_indicators_and_no_fake_ml(self):
        req = PredictRequest(**OK)
        inds = {i.key: i for i in indicators.compute(req)}
        self.assertEqual(inds["bmi"].value, "26.8")
        self.assertEqual(inds["bp"].status, "watch")
        if not ml_model.is_available():
            r = ml_model.predict(req)
            self.assertFalse(r.available)
            self.assertIsNone(r.probability)


class NoBP(unittest.TestCase):
    def test_bp_optional(self):
        req = PredictRequest(**{**OK, "ap_hi": None, "ap_lo": None})
        inds = {i.key: i for i in indicators.compute(req)}
        self.assertEqual(inds["bp"].status, "info")
        r = ml_model.predict(req)
        self.assertFalse(r.available)
        self.assertIn("даралт", r.message)

    def test_half_bp_rejected(self):
        with self.assertRaises(ValidationError):
            PredictRequest(**{**OK, "ap_lo": None})


if __name__ == "__main__":
    unittest.main()
