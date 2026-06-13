// ===== Utilitários =====
function onlyDigits(str) {
  return (str || "").replace(/\D+/g, "");
}

function formatBRL(value) {
  const num = Number(value || 0);
  return num.toLocaleString("pt-BR", { 
    style: "currency", 
    currency: "BRL" 
  });
}

function parseMoneyBR(input) {
  const raw = (input || "").trim();
  if (!raw) return NaN;

  let str = raw.replace(/\s+/g, "");
  
  if (str.includes(",")) {
    str = str.replace(/\./g, "").replace(",", ".");
  } else {
    str = str.replace(/\./g, "");
  }

  const num = Number(str);
  return Number.isFinite(num) ? num : NaN;
}

function clamp(num, min, max) {
  return Math.max(min, Math.min(max, num));
}

function formatPercent(decimal) {
  return `${Math.round(decimal * 1000) / 10}%`;
}

// ===== Página de Captura (index.html) =====
(function initLeadCapture() {
  const leadForm = document.getElementById("leadForm");
  if (!leadForm) return;

  const fullName = document.getElementById("fullName");
  const whats = document.getElementById("whats");
  const cidade = document.getElementById("cidade");
  const uf = document.getElementById("uf");
  const area = document.getElementById("area");

  // Máscara para WhatsApp
  whats.addEventListener("input", () => {
    const digits = onlyDigits(whats.value).slice(0, 11);
    let formatted = digits;
    
    if (digits.length >= 2) {
      formatted = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    }
    if (digits.length >= 7) {
      formatted = `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    }
    
    whats.value = formatted;
  });

  leadForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const name = (fullName.value || "").trim();
    const phoneDigits = onlyDigits(whats.value);
    const cityValue = (cidade.value || "").trim();
    const stateValue = (uf.value || "").trim();
    const areaValue = (area.value || "").trim();

    // Validações
    if (name.length < 5) {
      alert("Por favor, informe seu nome completo.");
      return;
    }
    
    if (phoneDigits.length < 10) {
      alert("Por favor, informe um WhatsApp válido com DDD.");
      return;
    }
    
    if (!cityValue) {
      alert("Por favor, informe sua cidade.");
      return;
    }
    
    if (!stateValue) {
      alert("Por favor, selecione seu estado.");
      return;
    }
    
    if (!areaValue) {
      alert("Por favor, selecione sua área de atuação.");
      return;
    }

    // Armazenar dados (temporário, não público)
    sessionStorage.setItem("lead_name", name);
    sessionStorage.setItem("lead_whats", phoneDigits);
    sessionStorage.setItem("lead_cidade", cityValue);
    sessionStorage.setItem("lead_uf", stateValue);
    sessionStorage.setItem("lead_area", areaValue);
    sessionStorage.setItem("lead_timestamp", String(Date.now()));

    // Redirecionamento automático
    window.location.href = "./calculadora.html";
  });
})();

// ===== Página da Calculadora (calculadora.html) =====
(function initCalculator() {
  const calcForm = document.getElementById("calcForm");
  if (!calcForm) return;

  const greeting = document.getElementById("greeting");
  const tipoAtuacao = document.getElementById("tipoAtuacao");
  const pfBlock = document.getElementById("pfBlock");
  const pjBlock = document.getElementById("pjBlock");
  const pfFaturamento = document.getElementById("pfFaturamento");
  const pjFaturamento = document.getElementById("pjFaturamento");
  const expenseRate = document.getElementById("expenseRate");
  const issRate = document.getElementById("issRate");
  const ehEligibility = document.getElementById("ehEligibility");

  const result = document.getElementById("result");
  const kpiPfValue = document.getElementById("kpiPfValue");
  const kpiRecValue = document.getElementById("kpiRecValue");
  const kpiSaving = document.getElementById("kpiSaving");
  const tbody = document.getElementById("tbody");
  const analysisContent = document.getElementById("analysisContent");
  const ehNote = document.getElementById("ehNote");
  const locationNote = document.getElementById("locationNote");
  const whatsCta = document.getElementById("whatsCta");

  // Personalização da saudação
  const leadName = sessionStorage.getItem("lead_name");
  if (leadName) {
    const firstName = leadName.split(/\s+/)[0];
    greeting.textContent = `Olá, ${firstName}. Análise tributária personalizada para profissionais de saúde`;
  }

  // Mostrar/ocultar blocos conforme seleção
  tipoAtuacao.addEventListener("change", () => {
    const value = tipoAtuacao.value;
    
    pfBlock.classList.toggle("hidden", value !== "pf" && value !== "ambos");
    pjBlock.classList.toggle("hidden", value !== "pj" && value !== "ambos");
    
    // Atualizar required
    if (value === "pf") {
      pfFaturamento.required = true;
      pjFaturamento.required = false;
    } else if (value === "pj") {
      pfFaturamento.required = false;
      pjFaturamento.required = true;
    } else if (value === "ambos") {
      pfFaturamento.required = true;
      pjFaturamento.required = true;
    }
  });

  // Máscaras de moeda
  [pfFaturamento, pjFaturamento].forEach(input => {
    if (!input) return;
    
    input.addEventListener("input", () => {
      const num = parseMoneyBR(input.value);
      if (Number.isFinite(num)) {
        const clean = Math.round(num).toString();
        input.value = clean.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
      }
    });
  });

  // ===== Cálculos Tributários =====
  
  function calculatePessoaFisica(monthlyRevenue) {
    // IR + INSS para autônomo
    const inssRate = 0.11; // 11% sobre faturamento (simplificado)
    const inssValue = Math.min(monthlyRevenue * inssRate, 828.39); // teto 2024
    
    const baseIR = monthlyRevenue - inssValue;
    let irValue = 0;
    
    // Tabela progressiva anual dividida por 12 (valores 2024)
    const monthlyDeduction = 2259.20 / 12; // dedução padrão mensal
    const taxableIncome = Math.max(0, baseIR - monthlyDeduction);
    
    if (taxableIncome > 4664.68 / 12) {
      irValue = taxableIncome * 0.275 - (869.36 / 12);
    } else if (taxableIncome > 3751.05 / 12) {
      irValue = taxableIncome * 0.225 - (636.13 / 12);
    } else if (taxableIncome > 2826.65 / 12) {
      irValue = taxableIncome * 0.15 - (354.80 / 12);
    } else if (taxableIncome > 2112.00 / 12) {
      irValue = taxableIncome * 0.075 - (142.80 / 12);
    }
    
    irValue = Math.max(0, irValue);
    const totalTax = inssValue + irValue;
    const effectiveRate = totalTax / monthlyRevenue;
    
    return {
      name: "Pessoa Física (Carnê-Leão)",
      tax: totalTax,
      rate: effectiveRate,
      net: monthlyRevenue - totalTax,
      details: `INSS: ${formatBRL(inssValue)} + IR: ${formatBRL(irValue)}`
    };
  }

  function calculateSimplesNacional(monthlyRevenue) {
    // Anexo III - Serviços
    let rate = 0.06;
    if (monthlyRevenue > 180000 / 12) rate = 0.08;
    if (monthlyRevenue > 360000 / 12) rate = 0.105;
    if (monthlyRevenue > 720000 / 12) rate = 0.14;
    if (monthlyRevenue > 1800000 / 12) rate = 0.17;
    
    const tax = monthlyRevenue * rate;
    return {
      name: "Simples Nacional",
      tax: tax,
      rate: rate,
      net: monthlyRevenue - tax,
      details: `Alíquota única: ${formatPercent(rate)}`
    };
  }

  function calculateLucroPresumido(monthlyRevenue, issPercentage, hasHospitalEquivalence = false) {
    const presumedProfit = monthlyRevenue * 0.32; // 32% para serviços
    
    // IRPJ + CSLL
    const irpj = presumedProfit * 0.15;
    const csll = presumedProfit * 0.09;
    
    // PIS + COFINS
    const pis = monthlyRevenue * 0.0065;
    const cofins = monthlyRevenue * 0.03;
    
    // ISS - reduzido se equiparação hospitalar
    const issBase = hasHospitalEquivalence ? monthlyRevenue * 0.7 : monthlyRevenue;
    const iss = issBase * (issPercentage / 100);
    
    const totalTax = irpj + csll + pis + cofins + iss;
    const effectiveRate = totalTax / monthlyRevenue;
    const suffix = hasHospitalEquivalence ? " (c/ Equiparação Hospitalar)" : "";
    
    return {
      name: `Lucro Presumido${suffix}`,
      tax: totalTax,
      rate: effectiveRate,
      net: monthlyRevenue - totalTax,
      details: `IRPJ/CSLL: ${formatBRL(irpj + csll)} + PIS/COFINS: ${formatBRL(pis + cofins)} + ISS: ${formatBRL(iss)}`,
      isOptimized: hasHospitalEquivalence
    };
  }

  function calculateLucroReal(monthlyRevenue, expensePercentage, issPercentage) {
    const expenses = monthlyRevenue * (expensePercentage / 100);
    const profit = Math.max(0, monthlyRevenue - expenses);
    
    // IRPJ + CSLL sobre lucro real
    const irpj = profit * 0.15;
    const csll = profit * 0.09;
    
    // PIS + COFINS sobre faturamento
    const pis = monthlyRevenue * 0.0165;
    const cofins = monthlyRevenue * 0.076;
    
    // ISS
    const iss = monthlyRevenue * (issPercentage / 100);
    
    const totalTax = irpj + csll + pis + cofins + iss;
    const effectiveRate = totalTax / monthlyRevenue;
    
    return {
      name: "Lucro Real",
      tax: totalTax,
      rate: effectiveRate,
      net: monthlyRevenue - totalTax,
      details: `IRPJ/CSLL: ${formatBRL(irpj + csll)} + PIS/COFINS: ${formatBRL(pis + cofins)} + ISS: ${formatBRL(iss)}`
    };
  }

  function buildWhatsAppLink() {
    const phone = "5567992879052";
    const name = sessionStorage.getItem("lead_name") || "Doutor(a)";
    const whatsNumber = sessionStorage.getItem("lead_whats") || "";
    const cidade = sessionStorage.getItem("lead_cidade") || "";
    const uf = sessionStorage.getItem("lead_uf") || "";
    const area = sessionStorage.getItem("lead_area") || "";
    
    const pfRev = parseMoneyBR(pfFaturamento.value);
    const pjRev = parseMoneyBR(pjFaturamento.value);
    
    let revenueText = "";
    if (Number.isFinite(pfRev) && Number.isFinite(pjRev)) {
      revenueText = `Faturamento: PF ${formatBRL(pfRev)}/mês, PJ ${formatBRL(pjRev)}/mês. `;
    } else if (Number.isFinite(pfRev)) {
      revenueText = `Faturamento PF: ${formatBRL(pfRev)}/mês. `;
    } else if (Number.isFinite(pjRev)) {
      revenueText = `Faturamento PJ: ${formatBRL(pjRev)}/mês. `;
    }

    const message = 
      `Olá, Dr. Contábil Michel! Sou ${name}` +
      (whatsNumber ? ` (WhatsApp: ${whatsNumber})` : "") + 
      (cidade && uf ? `, de ${cidade}/${uf}` : "") +
      (area ? `, área: ${area}` : "") + ". " +
      revenueText +
      "Realizei a simulação tributária e gostaria de uma consultoria especializada para otimização fiscal na área da saúde.";

    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  }

  function generateAnalysis(scenarios, bestScenario, tipo) {
    const leadArea = sessionStorage.getItem("lead_area") || "";
    
    let areaSpecificAdvice = "";
    switch (leadArea) {
      case "clinica":
        areaSpecificAdvice = "Para clínicas, a equiparação hospitalar pode ser especialmente vantajosa, permitindo redução significativa do ISS.";
        break;
      case "laboratorio":
        areaSpecificAdvice = "Laboratórios frequentemente se beneficiam da equiparação hospitalar, além de possíveis incentivos específicos do setor.";
        break;
      case "medico":
        areaSpecificAdvice = "Médicos autônomos devem avaliar cuidadosamente a transição PF→PJ considerando volume de faturamento e estrutura operacional.";
        break;
      default:
        areaSpecificAdvice = "Sua área de atuação pode ter particularidades tributárias específicas que merecem análise detalhada.";
    }

    const pfScenario = scenarios.find(s => s.name.includes("Pessoa Física"));
    const pjScenarios = scenarios.filter(s => !s.name.includes("Pessoa Física"));
    
    let comparison = "";
    if (pfScenario && pjScenarios.length > 0) {
      const bestPJ = pjScenarios.reduce((best, current) => 
        current.tax < best.tax ? current : best
      );
      
      const saving = pfScenario.tax - bestPJ.tax;
      if (saving > 0) {
        comparison = `<p><strong>Vantagem PJ:</strong> A modalidade ${bestPJ.name} 
        representa uma economia de ${formatBRL(saving)}/mês (${formatBRL(saving * 12)}/ano) 
        em relação à Pessoa Física.</p>`;
      } else {
        comparison = `<p><strong>Análise:</strong> Neste cenário, a Pessoa Física apresenta 
        carga tributária competitive, mas outros fatores (proteção patrimonial, credibilidade, 
        distribuição de lucros) podem favorecer a PJ.</p>`;
      }
    }

    return `
      <h4>Análise personalizada</h4>
      <p>${areaSpecificAdvice}</p>
      ${comparison}
      <p><strong>Recomendação técnica:</strong> ${bestScenario.name} apresenta a menor carga 
      tributária estimada (${formatPercent(bestScenario.rate)}), resultando em maior 
      disponibilidade de recursos para reinvestimento e crescimento.</p>
      
      <h4>Próximos passos recomendados:</h4>
      <ul>
        <li>Análise detalhada da estrutura atual e adequações necessárias</li>
        <li>Verificação de requisitos para equiparação hospitalar (se aplicável)</li>
        <li>Planejamento da transição tributária com cronograma adequado</li>
        <li>Implementação de controles e rotinas fiscais otimizadas</li>
        <li>Acompanhamento periódico para ajustes conforme crescimento</li>
      </ul>
    `;
  }

  calcForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const tipo = tipoAtuacao.value;
    const pfRev = parseMoneyBR(pfFaturamento.value);
    const pjRev = parseMoneyBR(pjFaturamento.value);
    const expPct = Number(expenseRate.value || 40);
    const issPct = Number(issRate.value || 3);
    const ehStatus = ehEligibility.value;

    const scenarios = [];

    // Validações por tipo
    if (tipo === "pf" && (!Number.isFinite(pfRev) || pfRev <= 0)) {
      alert("Informe um faturamento válido para Pessoa Física.");
      return;
    }
    
    if (tipo === "pj" && (!Number.isFinite(pjRev) || pjRev <= 0)) {
      alert("Informe um faturamento válido para Pessoa Jurídica.");
      return;
    }
    
    if (tipo === "ambos") {
      if (!Number.isFinite(pfRev) || pfRev <= 0) {
        alert("Informe um faturamento válido para Pessoa Física.");
        return;
      }
      if (!Number.isFinite(pjRev) || pjRev <= 0) {
        alert("Informe um faturamento válido para Pessoa Jurídica.");
        return;
      }
    }

    // Cálculos conforme tipo
    if (tipo === "pf" || tipo === "ambos") {
      scenarios.push(calculatePessoaFisica(pfRev));
    }

    if (tipo === "pj" || tipo === "ambos") {
      scenarios.push(calculateSimplesNacional(pjRev));
      scenarios.push(calculateLucroPresumido(pjRev, issPct, false));
      
      if (ehStatus !== "no") {
        scenarios.push(calculateLucroPresumido(pjRev, issPct, true));
      }
      
      scenarios.push(calculateLucroReal(pjRev, expPct, issPct));
    }

    // Ordenar por menor imposto
    scenarios.sort((a, b) => a.tax - b.tax);

    const bestScenario = scenarios[0];
    const worstScenario = scenarios[scenarios.length - 1];
    const savings = Math.max(0, worstScenario.tax - bestScenario.tax);

    // Atualizar KPIs
    if (tipo === "pf" || tipo === "ambos") {
      const pfScenario = scenarios.find(s => s.name.includes("Pessoa Física"));
      kpiPfValue.textContent = pfScenario ? 
        `${formatBRL(pfScenario.tax)} (${formatPercent(pfScenario.rate)})` : 
        "—";
    } else {
      const kpiPf = document.getElementById("kpiPf");
      kpiPf.style.display = "none";
    }

    kpiRecValue.textContent = `${bestScenario.name} • ${formatBRL(bestScenario.tax)}`;
    kpiSaving.textContent = `${formatBRL(savings)} (${formatBRL(savings * 12)}/ano)`;

    // Tabela
    tbody.innerHTML = scenarios.map(scenario => {
      const isRecommended = scenario === bestScenario;
      const rowClass = isRecommended ? ' style="background: rgba(16, 185, 129, 0.1);"' : '';
      const nameClass = isRecommended ? ' style="color: #10b981; font-weight: 700;"' : '';
      
      return `
        <tr${rowClass}>
          <td${nameClass}>${scenario.name}</td>
          <td>${formatPercent(scenario.rate)}</td>
          <td>${formatBRL(scenario.tax)}</td>
          <td>${formatBRL(scenario.net)}</td>
        </tr>
      `;
    }).join("");

    // Análise detalhada
    analysisContent.innerHTML = generateAnalysis(scenarios, bestScenario, tipo);

    // Notas contextuais
    const cidade = sessionStorage.getItem("lead_cidade");
    const uf = sessionStorage.getItem("lead_uf");
    
    locationNote.textContent = cidade && uf ? 
      `Simulação considerou ISS de ${issPct}% para ${cidade}/${uf}. As alíquotas podem variar conforme legislação municipal específica.` : 
      `Simulação considerou ISS de ${issPct}%. Verificar legislação específica do seu município.`;

    let ehMessage = "";
    switch (ehStatus) {
      case "yes":
        ehMessage = "Você indicou possuir estrutura para equiparação hospitalar. Este benefício pode resultar em economia significativa de ISS, mas requer verificação de conformidade com todos os requisitos legais.";
        break;
      case "no":
        ehMessage = "Você indicou não possuir estrutura atual para equiparação hospitalar. Uma análise pode identificar adequações viáveis para obter este benefício fiscal.";
        break;
      default:
        ehMessage = "A equiparação hospitalar é um benefício fiscal relevante para profissionais de saúde. Uma avaliação técnica pode determinar sua elegibilidade e os passos necessários.";
    }
    ehNote.textContent = ehMessage;

    // Link WhatsApp
    whatsCta.href = buildWhatsAppLink();

    // Mostrar resultado
    result.classList.remove("hidden");
    result.scrollIntoView({ behavior: "smooth", block: "start" });
  });
})();
