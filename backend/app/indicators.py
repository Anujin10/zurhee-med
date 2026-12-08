"""ML-ээс ТУСДАА, тодорхой дүрэмд суурилсан үзүүлэлтүүд (БЖИ, даралтын ангилал).
Эдгээр нь ДЭМБ-ын нийтлэг босго (БЖИ 25/30; даралт 140/90). Онош биш."""
from .schemas import Indicator, PredictRequest

CHOL = {1: "Хэвийн", 2: "Хэвийнээс дээш", 3: "Маш өндөр"}


def bmi(height_cm: float, weight_kg: float) -> float:
    return weight_kg / ((height_cm / 100) ** 2)


def compute(req: PredictRequest) -> list[Indicator]:
    out: list[Indicator] = []

    b = bmi(req.height, req.weight)
    if b < 18.5:
        s, n = "watch", "Жин хэвийнээс бага байна."
    elif b < 25:
        s, n = "ok", "ДЭМБ-ын зөвлөсөн хэвийн хүрээнд (18.5–24.9)."
    elif b < 30:
        s, n = "watch", "Илүүдэл жинтэй (БЖИ 25 ба түүнээс дээш)."
    else:
        s, n = "high", "Таргалалтын хүрээнд (БЖИ 30 ба түүнээс дээш)."
    out.append(Indicator(key="bmi", label="Биеийн жингийн индекс", value=f"{b:.1f}", status=s, note=n))

    hi, lo = req.ap_hi, req.ap_lo
    if hi is None:
        s, n = "info", "Даралтаа хэмжүүлээгүй байна. Эмийн сан, эмнэлэг, өрхийн эрүүл мэндийн төвд хэмжүүлж болно — хэмжсэний дараа ML үнэлгээ гарна."
        hi, lo = 0, 0
        out.append(Indicator(key="bp", label="Цусны даралт", value="Хэмжээгүй", status=s, note=n))
    elif hi >= 180 or lo >= 120:
        s, n = "high", "Маш өндөр. Хэрэв шинж тэмдэг (цээж өвдөх, хүчтэй толгой өвдөх, амьсгал давчдах) байвал 103, эс бөгөөс удахгүй эмчид хандана уу."
    elif hi >= 140 or lo >= 90:
        s, n = "high", "ДЭМБ-ын 140/90 босгоос дээш. Давтан хэмжиж, эмчээр шалгуулах нь зүйтэй."
    elif hi >= 130 or lo >= 85:
        s, n = "watch", "Босгод ойр. Тогтмол хэмжиж, амьдралын хэв маягаа анхаараарай."
    else:
        s, n = "ok", "140/90-ээс доош байна."
    if req.ap_hi is not None:
        out.append(Indicator(key="bp", label="Цусны даралт", value=f"{hi}/{lo} мм.муб", status=s, note=n))

    out.append(Indicator(
        key="cholesterol", label="Холестерин (ангилал)", value=CHOL[req.cholesterol],
        status="ok" if req.cholesterol == 1 else ("watch" if req.cholesterol == 2 else "high"),
        note="Таны сонгосон ангилал. Нарийн түвшнийг лабораторийн шинжилгээгээр мэднэ."))
    out.append(Indicator(
        key="gluc", label="Глюкоз (ангилал)", value=CHOL[req.gluc],
        status="ok" if req.gluc == 1 else ("watch" if req.gluc == 2 else "high"),
        note="Таны сонгосон ангилал. Чихрийн шижинг зөвхөн шинжилгээгээр оношилно."))

    out.append(Indicator(
        key="smoke", label="Тамхи", value="Татдаг" if req.smoke else "Татдаггүй",
        status="high" if req.smoke else "ok",
        note="Тамхи татахаа болиход зүрхний эрсдэл хурдан буурдаг." if req.smoke else "Сайн байна."))
    out.append(Indicator(
        key="alco", label="Архи", value="Хэрэглэдэг" if req.alco else "Хэрэглэдэггүй",
        status="watch" if req.alco else "ok",
        note="ДЭМБ: эрсдэлгүй хэмжээ байхгүй, бага байх тусам сайн." if req.alco else "Сайн байна."))
    out.append(Indicator(
        key="active", label="Хөдөлгөөн", value="Идэвхтэй" if req.active else "Бага",
        status="ok" if req.active else "watch",
        note="Долоо хоногт 150+ минут хөдөлгөөнийг үргэлжлүүлээрэй." if req.active
        else "ДЭМБ: долоо хоногт дор хаяж 150 минут дунд зэргийн хөдөлгөөн зөвлөдөг."))
    return out


def context_summary(req: PredictRequest) -> str:
    """AI зөвлөхөд өгөх товч (нэргүй) тойм."""
    bp = f"{req.ap_hi}/{req.ap_lo}" if req.ap_hi is not None else "мэдэгдэхгүй"
    return (f"Нас {req.age}, БЖИ {bmi(req.height, req.weight):.1f}, даралт {bp}, "
            f"холестерин ангилал {req.cholesterol}/3, глюкоз ангилал {req.gluc}/3, "
            f"тамхи {'тийм' if req.smoke else 'үгүй'}, архи {'тийм' if req.alco else 'үгүй'}, "
            f"хөдөлгөөн {'идэвхтэй' if req.active else 'бага'}")
