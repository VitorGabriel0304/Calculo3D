/* DESIGN: Oficina de Precisão — toda a lógica é local, legível e independente de bibliotecas. */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const fields = ["roll-price", "roll-weight", "piece-weight", "print-hours", "energy-hour", "extra-cost", "sale-price", "packaging-cost", "fixed-fee", "marketplace-fee", "target-margin"];
  const example = { "roll-price":"110", "roll-weight":"1", "piece-weight":"85", "print-hours":"4,5", "energy-hour":"0,95", "extra-cost":"2,50", "sale-price":"69,90", "packaging-cost":"3", "fixed-fee":"4", "marketplace-fee":"20", "target-margin":"30" };
  const empty = { "roll-price":"", "roll-weight":"1", "piece-weight":"", "print-hours":"", "energy-hour":"", "extra-cost":"", "sale-price":"", "packaging-cost":"", "fixed-fee":"4", "marketplace-fee":"20", "target-margin":"30" };
  const currency = new Intl.NumberFormat("pt-BR", { style:"currency", currency:"BRL" });
  const decimal = new Intl.NumberFormat("pt-BR", { minimumFractionDigits:0, maximumFractionDigits:2 });

  function toNumber(value) {
    const normalized = String(value).trim().replace(/\./g, "").replace(",", ".");
    const parsed = Number.parseFloat(normalized);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  }
  function setText(id, value) { $(id).textContent = value; }
  function formatPieces(value) { return `${value} ${value === 1 ? "peça" : "peças"}`; }

  function calculate() {
    const rollPrice = toNumber($("roll-price").value);
    const rollWeightGrams = toNumber($("roll-weight").value) * 1000;
    const pieceWeight = toNumber($("piece-weight").value);
    const printHours = toNumber($("print-hours").value);
    const energyHour = toNumber($("energy-hour").value);
    const extraCost = toNumber($("extra-cost").value);
    const salePrice = toNumber($("sale-price").value);
    const packaging = toNumber($("packaging-cost").value);
    const fixedFee = toNumber($("fixed-fee").value);
    const feePercent = toNumber($("marketplace-fee").value);
    const targetMargin = toNumber($("target-margin").value);

    const costPerGram = rollWeightGrams > 0 ? rollPrice / rollWeightGrams : 0;
    const pieceRollPercent = rollWeightGrams > 0 ? (pieceWeight / rollWeightGrams) * 100 : 0;
    const estimatedYield = pieceWeight > 0 ? Math.floor(rollWeightGrams / pieceWeight) : 0;
    const filamentCost = pieceWeight * costPerGram;
    const energyCost = printHours * energyHour;
    const printCost = filamentCost + energyCost + extraCost;
    const totalCost = printCost + packaging;
    const marketplaceFee = fixedFee + salePrice * (feePercent / 100);
    const netRevenue = salePrice - marketplaceFee;
    const profit = netRevenue - totalCost;
    const margin = salePrice > 0 ? (profit / salePrice) * 100 : 0;
    const breakEven = feePercent < 100 ? (totalCost + fixedFee) / (1 - feePercent / 100) : 0;
    const suggestedDenominator = 1 - feePercent / 100 - targetMargin / 100;
    const suggestedPrice = suggestedDenominator > 0 ? (totalCost + fixedFee) / suggestedDenominator : 0;
    const printShare = totalCost > 0 ? (printCost / totalCost) * 100 : 0;
    const packagingShare = totalCost > 0 ? (packaging / totalCost) * 100 : 0;

    setText("piece-roll-percent", `${decimal.format(pieceRollPercent)}%`);
    setText("dial-percent", `${decimal.format(pieceRollPercent)}%`);
    $("piece-roll-dial").style.setProperty("--progress", `${Math.min(pieceRollPercent, 100)}%`);
    setText("estimated-yield", formatPieces(estimatedYield));
    setText("yield-card", formatPieces(estimatedYield));
    setText("cost-per-gram", currency.format(costPerGram));
    setText("filament-cost", currency.format(filamentCost));
    setText("energy-cost", currency.format(energyCost));
    setText("print-cost", currency.format(printCost));
    setText("total-cost", currency.format(totalCost));
    setText("print-cost-bar", currency.format(printCost));
    setText("packaging-cost-bar", currency.format(packaging));
    $("print-cost-share").style.width = `${printShare}%`;
    $("packaging-cost-share").style.width = `${packagingShare}%`;
    setText("profit", currency.format(profit));
    setText("profit-margin", `${decimal.format(margin)}% de margem`);
    $("margin-bar").style.width = `${Math.min(Math.max(margin, 0), 100)}%`;
    setText("sale-price-summary", currency.format(salePrice));
    setText("marketplace-total-fee", currency.format(marketplaceFee));
    setText("total-cost-summary", currency.format(totalCost));
    setText("net-revenue", currency.format(netRevenue));
    setText("break-even", currency.format(breakEven));
    setText("suggested-price", currency.format(suggestedPrice));
    setText("target-margin-label", `COM ${decimal.format(targetMargin)}% DE MARGEM`);
    $("margin-alert").hidden = suggestedDenominator > 0;

    const profitCard = $("profit-card");
    profitCard.classList.toggle("is-caution", margin >= 0 && margin < targetMargin);
    profitCard.classList.toggle("is-negative", margin < 0);
    const message = margin >= targetMargin ? "A margem atual atende à sua meta configurada." : margin >= 0 ? "A venda é positiva, mas está abaixo da margem desejada." : "O cenário atual gera prejuízo; ajuste o preço ou os custos.";
    setText("profit-message", message);

    return { rollPrice, rollWeightGrams, pieceWeight, printHours, energyHour, extraCost, salePrice, packaging, fixedFee, feePercent, targetMargin, costPerGram, pieceRollPercent, estimatedYield, filamentCost, energyCost, printCost, totalCost, marketplaceFee, netRevenue, profit, margin, breakEven, suggestedPrice };
  }

  function fill(values) { fields.forEach((field) => { $(field).value = values[field]; }); calculate(); }
  function summary() {
    const data = calculate();
    return [
      "PRINTCOST 3D — RESUMO DE PRECIFICAÇÃO",
      `Custo por grama: ${currency.format(data.costPerGram)}`,
      `A peça usa: ${decimal.format(data.pieceRollPercent)}% do rolo`,
      `Custo do filamento: ${currency.format(data.filamentCost)}`,
      `Custo da impressão: ${currency.format(data.printCost)}`,
      `Custo total com embalagem: ${currency.format(data.totalCost)}`,
      `Taxas de marketplace: ${currency.format(data.marketplaceFee)}`,
      `Preço de venda: ${currency.format(data.salePrice)}`,
      `Lucro estimado: ${currency.format(data.profit)} (${decimal.format(data.margin)}%)`,
      `Preço mínimo: ${currency.format(data.breakEven)}`,
      `Preço sugerido: ${currency.format(data.suggestedPrice)}`
    ].join("\n");
  }

  fields.forEach((field) => $(field).addEventListener("input", calculate));
  $("calculator-form").addEventListener("submit", (event) => event.preventDefault());
  $("example-btn").addEventListener("click", () => fill(example));
  $("clear-btn").addEventListener("click", () => fill(empty));
  $("copy-btn").addEventListener("click", async () => {
    const button = $("copy-btn"), label = $("copy-button-text");
    try {
      await navigator.clipboard.writeText(summary());
      button.classList.add("is-copied"); label.textContent = "Resumo copiado";
      window.setTimeout(() => { button.classList.remove("is-copied"); label.textContent = "Copiar resumo da simulação"; }, 2400);
    } catch { label.textContent = "Não foi possível copiar"; window.setTimeout(() => { label.textContent = "Copiar resumo da simulação"; }, 2400); }
  });
  calculate();
})();
