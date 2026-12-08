import Icon from "./Icon.jsx";

export default function Disclaimer({ compact = false }) {
  return (
    <p className={`disclaimer ${compact ? "compact" : ""}`}>
      <Icon name="shield" size={16} />
      <span>
        Энэ апп нь мэдээлэл өгөх, танин мэдэхүйн зориулалттай бөгөөд эмчийн оношилгоо, эмчилгээг орлохгүй.
        Яаралтай үед <a href="tel:103">103</a> руу залгана уу.
      </span>
    </p>
  );
}
