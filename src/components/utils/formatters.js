export const formatCurrency = (value) => {
  const amount = Number(value || 0);
  return `£${amount.toFixed(2)}`;
};

export const formatDate = (dateString) => {
  if (!dateString) return "-";
  if (dateString.includes("/")) {
    return dateString;
  }
  const [year, month, day] = dateString.split("-");
  if (!year || !month || !day) return dateString;
  return `${day}/${month}/${year}`;
};

export const normalizeDate = (dateString) => {
  if (!dateString) return "";
  if (dateString.includes("-")) {
    const [year, month, day] = dateString.split("-");
    if (year && month && day) {
      return `${day}/${month}/${year}`;
    }
  }
  return dateString;
};
