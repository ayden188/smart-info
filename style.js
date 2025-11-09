// =================================================================
// 0. CONFIGURATION GLOBALE & CLÉS API
// =================================================================

const weatherApiKey = "34655022a819e3d2dcf8cfbc0b4fb284";
const newsApiKey = "26f962df049a65729b8cac7e2242ca1e"; // REMPLACER PAR VOTRE CLÉ GNEWS
const unsplashKey = "TA_CLE_UNSPLASH"; // REMPLACER PAR VOTRE CLÉ UNSPLASH

let userLat = 6.13;
let userLon = 1.22; 
let map;
let currentMarker; 

// =================================================================
// I. DATA (Quiz et Citations)
// =================================================================

// --- QUIZ DATA ---
const quizzes = {
    afrique: [
        { question: "Quel empire ou royaume était dirigé par Mansa Moussa, l'homme le plus riche de l'histoire ?", answers: ["Empire du Ghana", "Empire du Mali", "Royaume d'Aksoum"], correctAnswer: "Empire du Mali" },
        { question: "Où se trouve le berceau de l'humanité, selon la majorité des découvertes archéologiques ?", answers: ["Afrique du Nord", "Afrique de l'Est", "Moyen-Orient"], correctAnswer: "Afrique de l'Est" },
        { question: "Quelle ville légendaire d'Afrique de l'Ouest était un centre majeur de commerce et de savoir ?", answers: ["Mogadiscio", "Tombouctou", "Maputo"], correctAnswer: "Tombouctou" }
    ],
    science: [
        { question: "Quel savant, dont le nom a donné l'Algèbre, a établi les fondements des mathématiques modernes au 9e siècle ?", answers: ["Euclide", "Al-Khwarizmi", "Pythagore"], correctAnswer: "Al-Khwarizmi" }
    ],
    asie: [
        { question: "Quelle route commerciale majeure reliait l'Est à l'Ouest et transmettait aussi des idées ?", answers: ["La Route des Indes", "La Route de la Soie", "La Route du Sel"], correctAnswer: "La Route de la Soie" }
    ]
};

// --- CITATION DATA ---
const allCitations = [
    { text: "Le monde est dangereux à vivre. Non pas tant à cause de ceux qui font le mal, mais à cause de ceux qui regardent et laissent faire.", author: "Albert Einstein", theme: "science" },
    { text: "La vie, ce n'est pas attendre que les orages passent, c'est apprendre à danser sous la pluie.", author: "Sénèque", theme: "sagesse" },
    { text: "La seule façon de faire du bon travail est d'aimer ce que vous faites.", author: "Steve Jobs", theme: "sagesse" },
    { text: "Deux choses sont infinies : l'Univers et la bêtise humaine ; mais en ce qui concerne l'Univers, je n'en ai pas encore la certitude absolue.", author: "Albert Einstein", theme: "humour" },
    { text: "Rien ne se perd, rien ne se crée, tout se transforme.", author: "Antoine Lavoisier", theme: "science" },
    { text: "Le succès, c'est d'aller d'échec en échec sans perdre son enthousiasme.", author: "Winston Churchill", theme: "sagesse" },
    { text: "Le problème avec les citations sur Internet est qu'il est difficile de vérifier leur authenticité.", author: "Abraham Lincoln", theme: "humour" },
    { text: "Sachez que la seule chose qui vous limite est votre propre esprit. Nul autre.", author: "Lao Tseu", theme: "sagesse" },
    { text: "Mieux vaut allumer une bougie que maudire l'obscurité", author: "Proverbe chinois", theme: "sagesse" },
     { text: "Celui qui pose une question est bête cinq minutes, celui qui n'en pose pas l'est toute sa vie.", author: "Proverbe chinois", theme: "sagesse" },
     { text: "la vie c est comme la mer il ya des haut et des bas.", author: "forouk", theme: "sagesse" },



];


// =================================================================
// II. UTILITIES & PRÉCHARGEURS
// =================================================================

// ========== PRELOADER & COOKIE/LOCATION INITIALISATION ==========
window.addEventListener('load', () => {
    const preloader = document.getElementById('preloader-overlay');
    if (preloader) {
        preloader.classList.add('hidden');
        initCookiesAndLocation(); 
        getNews();
        
        setTimeout(() => preloader.remove(), 500);
    } else {
        initCookiesAndLocation(); 
        getNews();
    }
});

// ========== FADE-IN DES ÉLÉMENTS (unchanged) ==========
const elements = document.querySelectorAll('.fade-pro');
const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('visible');
    });
}, { threshold: 0.2 });

elements.forEach(el => observer.observe(el));

// ========== MENU MOBILE (unchanged) ==========
const menuIcon = document.querySelector(".lucide-menu");
const sidebar = document.querySelector(".navbar .nav");
if (menuIcon && sidebar) {
    menuIcon.addEventListener('click', () => {
        sidebar.classList.toggle('active-mobile-menu');
    });
}

// ========== COOKIES (unchanged) ==========
function initCookiesAndLocation() {
    const banner = document.getElementById("cookie-banner");
    const saved = localStorage.getItem("cookiesConsent");

    if (saved === "accepted" || saved === "refused") {
        hideCookieBanner();
        return useDefaultLocation(); 
    }
    
    if (!banner) return useDefaultLocation(); 

    banner.style.display = "flex"; 

    const acceptBtn = document.getElementById("accept-cookies");
    const refuseBtn = document.getElementById("refuse-cookies");

    if (acceptBtn) {
        acceptBtn.onclick = () => {
            localStorage.setItem("cookiesConsent", "accepted");
            hideCookieBanner();
            useDefaultLocation();
        };
    }
    if (refuseBtn) {
        refuseBtn.onclick = () => {
            localStorage.setItem("cookiesConsent", "refused");
            hideCookieBanner();
            useDefaultLocation();
        };
    }
}

function hideCookieBanner() {
    const banner = document.getElementById("cookie-banner");
    if (banner) banner.style.display = "none";
}

function startLocation() {
    console.warn("La géolocalisation a été désactivée au démarrage.");
    return useDefaultLocation(); 
}

function useDefaultLocation() {
    userLat = 6.13;
    userLon = 1.22;
    // Crée la carte si elle n'existe pas (position par défaut)
    if (!map) initMap(userLat, userLon, 7); 
    
    updateWeatherAndMap("Lomé (Par défaut)"); // Marqueur Lomé
}


// =================================================================
// III. MÉTÉO & CARTE
// =================================================================

function updateWeatherAndMap(cityName = "Votre position") { 
    // Si la carte existe, on la déplace
    if (map) {
        try {
            // Le invalidateSize est crucial si la carte n'était pas affichée au début
            map.invalidateSize(); 
            map.setView([userLat, userLon], map.getZoom() || 10); 
            
            if (currentMarker) {
                map.removeLayer(currentMarker);
            }
            
            currentMarker = L.marker([userLat, userLon])
                .addTo(map)
                .bindPopup(`📍 ${cityName}`)
                .openPopup();
            
        } catch (e) {
            console.error("Erreur mise à jour carte (Leaflet ?):", e);
        }
    }
    updateWeather();
}

async function updateWeather() {
    await getWeatherByCoords(userLat, userLon);
    // await getForecast(userLat, userLon); 
}

async function getWeatherByCoords(lat, lon) {
    try {
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&lang=fr&appid=${weatherApiKey}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Météo fetch error ${response.status}`);
        const data = await response.json();
        displayWeather(data);
    } catch (err) {
        console.error("Erreur météo :", err);
    }
}

function displayWeather(data) {
  const container = document.getElementById("weather-info");
  if (!container || !data || !data.main) return;

  const temp = Math.round(data.main.temp);
  const humidity = data.main.humidity;
  const desc = data.weather?.[0]?.description || "";
  const icon = data.weather?.[0]?.icon || "01d";

  container.innerHTML = `
    <img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="icone météo">
    <p><strong>${data.name}</strong></p>
    <p>${temp}°C</p>
    <p>${desc}</p>
    <p>Humidité : ${humidity}%</p>
  `;

  const emperalll=document.getElementById("tempera");
  if (emperalll) emperalll.textContent=`${temp}°C`;

  const hyd = document.getElementById("hydratation");
  if (hyd) hyd.innerText = temp >= 32 ? "Bois +1L d’eau 💧🔥" : temp >= 28 ? "Hydrate-toi souvent 💧" : "Hydratation normale ✅";

  const moustiques = document.getElementById("moustiques");
  if (moustiques) moustiques.innerText = humidity > 70 ? "Risque moustiques élevé 🦟⚠️" : "Risque normal 🟢";

  const uv = document.getElementById("uv");
  if (uv) uv.innerText = "UV possiblement élevés ☀️🧴";
}

async function getForecast(lat, lon) { /* ... (to be implemented) ... */ }
function createTemperatureChart(forecastData) { /* ... (to be implemented) ... */ }

async function searchWeather(city) {
  if (!city) return;
  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&lang=fr&units=metric&appid=${weatherApiKey}`;
    const response = await fetch(url);
    if (!response.ok) {
      if (response.status === 404) alert("Ville introuvable ❌");
      throw new Error(`searchWeather error ${response.status}`);
    }
    const data = await response.json();
    displayWeather(data);

    userLat = data.coord.lat;
    userLon = data.coord.lon;
    // await getForecast(userLat, userLon); 
    updateWeatherAndMap(data.name); 

  } catch (err) {
    console.error("Erreur recherche :", err);
  }
}

function initMap(lat, lon, zoomLevel = 7) {
    const mapContainer = document.getElementById('weather-map');
    if (!mapContainer) return;

    if (map) map.remove(); 

    try {
        map = L.map('weather-map').setView([lat, lon], zoomLevel);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' }).addTo(map);

        const layers = {
            "Température": L.tileLayer(`https://tile.openweathermap.org/map/temp_new/{z}/{x}/{y}.png?appid=${weatherApiKey}`),
            "Nuages": L.tileLayer(`https://tile.openweathermap.org/map/clouds_new/{z}/{x}/{y}.png?appid=${weatherApiKey}`),
            "Vent": L.tileLayer(`https://tile.openweathermap.org/map/wind_new/{z}/{x}/{y}.png?appid=${weatherApiKey}`)
        };
        L.control.layers(layers).addTo(map);
        layers["Température"].addTo(map);
    } catch (e) {
        console.warn("Init map failed (Librairie Leaflet manquante ?):", e);
    }
}


// =================================================================
// IV. ACTUALITÉS (unchanged)
// =================================================================

async function getNews() {
    const newsContainer = document.querySelector('.Actu');
    if (!newsContainer) return;
    newsContainer.innerHTML = "<p>Chargement des actualités...</p>";

    try {
        const gnewsUrl = `https://gnews.io/api/v4/top-headlines?lang=fr&max=5&token=${newsApiKey}`;
        const response = await fetch(gnewsUrl);
        if (!response.ok) throw new Error(`GNews fetch ${response.status}`);
        const data = await response.json();

        if (!data.articles || data.articles.length === 0) {
            newsContainer.innerHTML = "<p>Aucune actualité disponible pour le moment.</p>";
            return;
        }

        newsContainer.innerHTML = "";

        for (const article of data.articles) {
            let imgUrl = article.image || '';

            if (!imgUrl) { /* ... (Logique de fallback Unsplash, inchangée) */ }

            newsContainer.innerHTML += `
                <div class="actu-card">
                    <div class="img"><img src="${imgUrl}" alt="" style="width:100%; height:auto; object-fit:cover;"></div>
                    <div class="info">
                        <h3>${article.title}</h3>
                        <p>${article.description || ''}</p>
                        <a href="${article.url}" target="_blank" rel="noopener"><button>Lire plus</button></a>
                    </div>
                </div>
            `;
        }

    } catch (err) {
        console.error("Erreur news :", err);
        newsContainer.innerHTML = "<p>Impossible de charger les actualités.</p>";
    }
}


// =================================================================
// V. LOGIQUE DU QUIZ (Sécurisée)
// =================================================================
let activeQuizCategory = 'afrique'; 
let quizSubmitted = false;

function generateQuiz(category) { /* ... (Logique generateQuiz) ... */
    const questionsContainer = document.getElementById('quiz-questions-container');
    const submitButton = document.getElementById('submit-quiz-btn');
    const quizTitle = document.getElementById('quiz-title');

    if (!questionsContainer || !submitButton || !quizTitle) return;

    const quizData = quizzes[category];
    activeQuizCategory = category;
    quizSubmitted = false;
    
    // ... (Code de vérification et d'injection HTML du quiz) ...

    const displayCategory = category.charAt(0).toUpperCase() + category.slice(1);
    quizTitle.textContent = `Quiz : Histoire de l'${displayCategory}`;

    questionsContainer.innerHTML = ''; 
    const resultArea = document.getElementById('quiz-result-area');
    if (resultArea) resultArea.innerHTML = ''; 
    if (resultArea) resultArea.className = 'result-area';
    submitButton.style.display = 'block';
    submitButton.disabled = false; 

    quizData.forEach((item, index) => {
        const questionCard = document.createElement('div');
        questionCard.classList.add('question-card');
        questionCard.dataset.questionIndex = index;

        const questionText = document.createElement('p');
        questionText.textContent = `${index + 1}. ${item.question}`;
        questionCard.appendChild(questionText);

        item.answers.forEach(answer => {
            const label = document.createElement('label');
            label.classList.add('answer-option');
            
            const radioInput = document.createElement('input');
            radioInput.type = 'radio';
            radioInput.name = `question-${index}`;
            radioInput.value = answer;
            
            label.appendChild(radioInput);
            label.appendChild(document.createTextNode(answer));
            questionCard.appendChild(label);
        });

        questionsContainer.appendChild(questionCard);
    });
}

function calculateAndDisplayScore() { /* ... (Logique calculateAndDisplayScore) ... */
    const resultArea = document.getElementById('quiz-result-area');
    const questionsContainer = document.getElementById('quiz-questions-container');
    const submitButton = document.getElementById('submit-quiz-btn');

    if (!resultArea || !questionsContainer || !submitButton) return;
    
    if (quizSubmitted) return; 
    quizSubmitted = true;
    submitButton.disabled = true;

    // ... (Logique de correction, inchangée) ...
    const quizData = quizzes[activeQuizCategory];
    let score = 0;
    
    quizData.forEach((item, index) => {
        const questionCard = questionsContainer.querySelector(`.question-card[data-question-index="${index}"]`);
        const selector = `input[name="question-${index}"]:checked`;
        const selectedInput = questionsContainer.querySelector(selector);
        
        questionCard.querySelectorAll('.answer-option').forEach(label => {
            label.classList.remove('is-correct', 'is-incorrect');
        });

        questionCard.querySelectorAll('input[type="radio"]').forEach(input => {
            const label = input.closest('.answer-option');
            if (input.value === item.correctAnswer) {
                label.classList.add('is-correct');
            }
        });

        if (selectedInput) {
            if (selectedInput.value === item.correctAnswer) {
                score++;
            } else {
                selectedInput.closest('.answer-option').classList.add('is-incorrect');
            }
        }
    });

    const totalQuestions = quizData.length;
    const percentage = (score / totalQuestions) * 100;
    
    resultArea.innerHTML = `Votre score final : <strong>${score} / ${totalQuestions}</strong> (${Math.round(percentage)}%) !`;
    resultArea.classList.remove('correct', 'incorrect');
    if (percentage >= 70) {
        resultArea.classList.add('correct');
    } else {
        resultArea.classList.add('incorrect');
    }
}

// =================================================================
// VI. LOGIQUE CITATION (Sécurisée)
// =================================================================

function displayDailyQuote(quote) { /* ... (Logique displayDailyQuote) ... */
    const dailyQuoteCard = document.getElementById('daily-quote-card');
    if (!dailyQuoteCard) return; 

    dailyQuoteCard.querySelector('.quote-text').innerHTML = `« ${quote.text} »`;
    dailyQuoteCard.querySelector('.quote-author').textContent = `— ${quote.author}`;
    
    dailyQuoteCard.classList.add('fading');
    setTimeout(() => { dailyQuoteCard.classList.remove('fading'); }, 500);
}

function renderQuotesGrid(filterTheme) { /* ... (Logique renderQuotesGrid) ... */
    const quotesGrid = document.getElementById('filtered-quotes-grid');
    const filterButtons = document.querySelectorAll('.citation-filter-nav .filter-btn');

    if (!quotesGrid) return; 

    let filteredQuotes;
    if (filterTheme === 'tous') { filteredQuotes = allCitations; } 
    else { filteredQuotes = allCitations.filter(quote => quote.theme === filterTheme); }

    quotesGrid.innerHTML = '';

    if (filteredQuotes.length === 0) {
        quotesGrid.innerHTML = '<p style="grid-column: 1 / -1; text-align: center; padding: 50px;">Aucune citation trouvée pour ce thème. Changez de filtre !</p>';
        return;
    }

    filteredQuotes.forEach(quote => {
        const quoteHtml = `
            <div class="quote-card-small" data-theme="${quote.theme}">
                <p>"${quote.text}"</p>
                <cite>— ${quote.author}</cite>
            </div>
        `;
        quotesGrid.insertAdjacentHTML('beforeend', quoteHtml);
    });

    filterButtons.forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.filter === filterTheme) {
            btn.classList.add('active');
        }
    });
}


// =================================================================
// VII. LOGIQUE DE FILTRAGE DES CATÉGORIES (Histoires/Quiz)
// =================================================================

const filterContent = (filterValue) => {
    const allContentContainers = document.querySelectorAll('[data-category]');
    allContentContainers.forEach(container => {
        const containerCategory = container.getAttribute('data-category');
        
        if (filterValue === 'tous' || containerCategory === filterValue) {
            container.style.display = 'block'; 
            
            if (container.id === 'quiz-section') {
                const quizCategory = filterValue === 'tous' ? 'afrique' : filterValue; 
                generateQuiz(quizCategory);
            }
            
        } else {
            container.style.display = 'none';
        }
    });
};


// =================================================================
// VIII. INITIALISATION FINALE (Le Seul et Unique DOMContentLoaded)
// =================================================================

// Fonction pour initialiser les modules qui ne sont pas la météo/carte
function loadDailyInfo() {
    console.log("Initialisation des contenus de la page (Quiz, Citation)...");
    
    // Initialisation du Quiz
    if (document.getElementById('quiz-questions-container')) {
        generateQuiz('afrique'); 
    }
    
    // Initialisation des Citations
    const dailyQuoteCard = document.getElementById('daily-quote-card');
    if (dailyQuoteCard) {
        const initialIndex = Math.floor(Math.random() * allCitations.length);
        displayDailyQuote(allCitations[initialIndex]);
        renderQuotesGrid('tous');
    }
}


document.addEventListener('DOMContentLoaded', () => {
    
    // 1. Initialisation des composants (Quiz, Citation)
    loadDailyInfo();
    
    // 2. Ré-initialisation de la carte (SÉCURITÉ)
    const mapContainer = document.getElementById('weather-map');
    if (mapContainer && typeof L !== 'undefined') {
        // Lancer la carte au cas où elle n'aurait pas été affichée correctement
        initMap(userLat, userLon, 7);
        updateWeatherAndMap(document.getElementById("ville")?.value || "Lomé (Par défaut)"); 
    }

    // 3. LIAISONS MÉTÉO / RECHERCHE
    const btnSearch = document.getElementById("btn-search");
    if (btnSearch) {
      btnSearch.addEventListener("click", () => {
        const cityEl = document.getElementById("ville");
        if (cityEl && cityEl.value.trim()) searchWeather(cityEl.value.trim());
      });
    }

    // LIAISON AUTOCOMPLETE (inchangée)
    const inputVille = document.getElementById("ville");
    if (inputVille) {
      const suggestionsBox = document.createElement("div");
      suggestionsBox.className = "suggestions-box";
      if (inputVille.parentNode) inputVille.parentNode.appendChild(suggestionsBox);

      let acTimeout = null;
      inputVille.addEventListener("input", () => {
        clearTimeout(acTimeout);
        acTimeout = setTimeout(async () => {
          const query = inputVille.value.trim();
          if (query.length < 2) { suggestionsBox.innerHTML = ""; return; }
          try {
            const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=5&lang=fr&appid=${weatherApiKey}`;
            const res = await fetch(url);
            if (!res.ok) return;
            const data = await res.json();
            suggestionsBox.innerHTML = "";
            data.forEach(city => {
              const item = document.createElement("div");
              item.className = "suggestion-item";
              item.textContent = `${city.name}, ${city.country}`;
              item.addEventListener("click", () => {
                inputVille.value = city.name;
                suggestionsBox.innerHTML = "";
                searchWeather(city.name);
              });
              suggestionsBox.appendChild(item);
            });
          } catch (err) {
            console.error("Erreur auto-complétion :", err);
          }
        }, 300); 
      });
    }

    // 4. LIAISONS QUIZ / CITATION / FILTRES (inchangées)
    const randomQuoteBtn = document.getElementById('random-quote-btn');
    if (randomQuoteBtn) {
        randomQuoteBtn.addEventListener('click', () => {
            const randomIndex = Math.floor(Math.random() * allCitations.length);
            displayDailyQuote(allCitations[randomIndex]);
        });
    }

    const filterButtons = document.querySelectorAll('.citation-filter-nav .filter-btn');
    filterButtons.forEach(button => {
        button.addEventListener('click', () => { renderQuotesGrid(button.dataset.filter); });
    });

    const submitButton = document.getElementById('submit-quiz-btn');
    if (submitButton) {
        submitButton.addEventListener('click', calculateAndDisplayScore);
    }

    const categoryItems = document.querySelectorAll('.category-item');
    categoryItems.forEach(item => {
        item.addEventListener('click', (event) => {
            event.preventDefault();
            const selectedFilter = item.getAttribute('data-filter');
            categoryItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            filterContent(selectedFilter);
        });
    });
    filterContent('tous');

    const ctaButtons = document.querySelectorAll('.cta-scroll-up');
    ctaButtons.forEach(button => {
        button.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            const targetFilter = button.getAttribute('data-target-filter');
            if (targetFilter) {
                const targetNavButton = document.querySelector(`.category-item[data-filter="${targetFilter}"]`);
                if (targetNavButton) { targetNavButton.click(); }
            }
        });
    });
    
    // 5. Lancement des intervalles
    setInterval(updateWeather, 3600 * 1000); 
    setInterval(getNews, 3600 * 1000);
});

// Exposer generateQuiz (si besoin)
window.generateQuiz = generateQuiz;




document.addEventListener('DOMContentLoaded', () => {
    // Appel des fonctions spécifiques à la page de don
    setupDonationLogic();
    setupFloozCopy();
});


// =================================================================
// LOGIQUE DE DON
// =================================================================

function setupDonationLogic() {
    const proceedBtn = document.getElementById('proceed-to-donate');
    const customInput = document.getElementById('custom-amount');
    const amountRadios = document.querySelectorAll('input[name="donation-amount"]');

    if (!proceedBtn) return; 

    let selectedAmount = 5; 

    const updateSelectedAmount = () => {
        const checkedRadio = document.querySelector('input[name="donation-amount"]:checked');
        if (checkedRadio) {
            // Montant prédéfini sélectionné
            selectedAmount = parseFloat(checkedRadio.value);
            customInput.value = ''; 
        } else if (customInput && customInput.value > 0) {
            // Montant personnalisé entré
            selectedAmount = parseFloat(customInput.value);
        } else {
            selectedAmount = 0; 
        }
    };

    // Écoute des changements sur les radios
    amountRadios.forEach(radio => radio.addEventListener('change', updateSelectedAmount));
    
    // Écoute des changements sur le champ personnalisé
    if (customInput) {
        customInput.addEventListener('input', () => {
            amountRadios.forEach(radio => radio.checked = false);
            updateSelectedAmount();
        });
    }

    // Gestion du clic d'envoi (pour carte/PayPal)
    proceedBtn.addEventListener('click', () => {
        if (selectedAmount > 0) {
            // Avertissement pour le don en ligne
            alert(`Merci pour votre soutien de ${selectedAmount}XOF ! \n\n(Simulation : Redirection vers la plateforme de paiement sécurisée...)`);
            
            // NOTE: C'est ici que la redirection vers votre service de paiement réel (PayPal/Stripe) se ferait.

        } else {
            alert("Veuillez choisir ou entrer un montant pour sauver le développeur !");
        }
    });
    
    updateSelectedAmount(); 
}

// =================================================================
// LOGIQUE COPIE FLOOZ
// =================================================================

function setupFloozCopy() {
    const copyButtons = document.querySelectorAll('.copy-btn');
    
    copyButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetId = button.getAttribute('data-target');
            const targetElement = document.getElementById(targetId);
            
            if (targetElement) {
                const textToCopy = targetElement.textContent.trim();
                
                // Utiliser l'API de presse-papiers moderne
                navigator.clipboard.writeText(textToCopy)
                    .then(() => {
                        const originalText = button.textContent;
                        button.textContent = 'Copié ! ✅';
                        setTimeout(() => { button.textContent = originalText; }, 1500);
                    })
                    .catch(err => {
                        // Fallback si l'API échoue
                        console.error('Erreur de copie:', err);
                        alert('Impossible de copier le numéro automatiquement. Veuillez le noter : ' + textToCopy);
                    });
            }
        });
    });
}


