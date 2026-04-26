// Indian numbering — convert a number into words (rupees + paise)
const ones = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen",
  "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];
const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigits(n) {
  if (n < 20) return ones[n];
  return (tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "")).trim();
}

function threeDigits(n) {
  let str = "";
  if (n >= 100) {
    str += ones[Math.floor(n / 100)] + " Hundred";
    n %= 100;
    if (n) str += " ";
  }
  if (n) str += twoDigits(n);
  return str;
}

function intToWords(num) {
  if (num === 0) return "Zero";
  let str = "";
  const crore = Math.floor(num / 10000000); num %= 10000000;
  const lakh = Math.floor(num / 100000); num %= 100000;
  const thousand = Math.floor(num / 1000); num %= 1000;
  const hundred = num;

  if (crore) str += threeDigits(crore) + " Crore ";
  if (lakh) str += twoDigits(lakh) + " Lakh ";
  if (thousand) str += twoDigits(thousand) + " Thousand ";
  if (hundred) str += threeDigits(hundred);
  return str.trim();
}

export function amountInWords(amount) {
  const rounded = Math.round(Number(amount) * 100) / 100;
  const rupees = Math.floor(rounded);
  const paise = Math.round((rounded - rupees) * 100);
  let result = `Rupees ${intToWords(rupees)}`;
  if (paise > 0) result += ` and ${intToWords(paise)} Paise`;
  result += " Only";
  return result;
}
