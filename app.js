// --- 상태 관리 (Application State) ---
let currentCategory = 'all';
let searchQuery = '';
let selectedQuickTag = '';

// 프롬프트 상태 관리
let currentPromptCategory = 'all';
let promptVisibleCount = 8;
const PROMPT_PAGE_SIZE = 12;

// --- DOM 요소 참조 ---
const bodyEl = document.body;
const themeToggleBtn = document.getElementById('theme-toggle');
const searchInput = document.getElementById('search-input');
const searchClearBtn = document.getElementById('search-clear-btn');
const searchBtn = document.getElementById('search-btn');
const quickTagBtns = document.querySelectorAll('.quick-tag-btn');

const promptTabsContainer = document.getElementById('prompt-tabs');
const promptGrid = document.getElementById('prompt-grid');
const promptMoreContainer = document.getElementById('prompt-more-container');
const promptMoreBtn = document.getElementById('prompt-more-btn');

const categoryList = document.getElementById('category-list');
const currentCategoryTitle = document.getElementById('current-category-title');
const serviceCountText = document.getElementById('service-count');
const servicesGrid = document.getElementById('services-grid');
const toastEl = document.getElementById('toast');

// --- 초기 설정 (Init) ---
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  renderCategories();
  renderPromptTabs();
  renderPromptHelper();
  renderServices();
  setupEventListeners();
});

// --- 테마 설정 (Theme Manager) ---
function initTheme() {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light') {
    bodyEl.classList.remove('dark-theme');
    themeToggleBtn.textContent = '☀️';
  } else {
    bodyEl.classList.add('dark-theme');
    themeToggleBtn.textContent = '🌙';
  }
}

function toggleTheme() {
  if (bodyEl.classList.contains('dark-theme')) {
    bodyEl.classList.remove('dark-theme');
    themeToggleBtn.textContent = '☀️';
    localStorage.setItem('theme', 'light');
  } else {
    bodyEl.classList.add('dark-theme');
    themeToggleBtn.textContent = '🌙';
    localStorage.setItem('theme', 'dark');
  }
}

// --- AI 서비스 카테고리 렌더링 ---
function renderCategories() {
  let categoryHtml = `
    <li>
      <button class="category-item-btn active" data-category="all">
        <span>📂 전체 보기</span>
        <span class="category-count">${aiServices.length}</span>
      </button>
    </li>
  `;

  Object.keys(aiCategories).forEach(catKey => {
    const count = aiServices.filter(service => service.category === catKey).length;
    categoryHtml += `
      <li>
        <button class="category-item-btn" data-category="${catKey}">
          <span>${aiCategories[catKey].split(' (')[0]}</span>
          <span class="category-count">${count}</span>
        </button>
      </li>
    `;
  });

  categoryList.innerHTML = categoryHtml;
}

// --- 프롬프트 헬퍼 카테고리 탭 렌더링 ---
function renderPromptTabs() {
  let tabsHtml = '';
  Object.keys(promptCategories).forEach(catKey => {
    const isActive = catKey === currentPromptCategory ? 'active' : '';
    tabsHtml += `
      <button class="prompt-tab-btn ${isActive}" data-prompt-category="${catKey}">
        ${promptCategories[catKey]}
      </button>
    `;
  });
  promptTabsContainer.innerHTML = tabsHtml;
}

// --- 프롬프트 헬퍼 렌더링 및 페이지네이션 ---
function renderPromptHelper() {
  // 1. 카테고리별 필터링
  const filteredPrompts = beginnerPrompts.filter(prompt => {
    return currentPromptCategory === 'all' || prompt.category === currentPromptCategory;
  });

  // 2. 가시성 개수만큼 자르기
  const visiblePrompts = filteredPrompts.slice(0, promptVisibleCount);

  // 3. HTML 렌더링
  let promptHtml = '';
  visiblePrompts.forEach((prompt) => {
    // 100개 프롬프트 속에서 이 프롬프트의 고유한 실제 index 찾기
    const actualIndex = beginnerPrompts.findIndex(p => p.title === prompt.title && p.template === prompt.template);
    
    promptHtml += `
      <div class="prompt-card" onclick="copyPromptText(${actualIndex})">
        <div>
          <h3 class="prompt-card-title">${prompt.title}</h3>
          <p class="prompt-card-desc">${prompt.desc}</p>
        </div>
        <button class="prompt-copy-btn" aria-label="프롬프트 복사">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
          </svg>
          복사하기
        </button>
      </div>
    `;
  });
  
  promptGrid.innerHTML = promptHtml;

  // 더보기 버튼 처리
  if (promptVisibleCount >= filteredPrompts.length) {
    promptMoreContainer.style.display = 'none';
  } else {
    promptMoreContainer.style.display = 'block';
    promptMoreBtn.textContent = `더 많은 프롬프트 보기 (+${Math.min(PROMPT_PAGE_SIZE, filteredPrompts.length - promptVisibleCount)}개)`;
  }
}

// --- 프롬프트 클립보드 복사 로직 ---
window.copyPromptText = function(index) {
  const prompt = beginnerPrompts[index];
  if (!prompt) return;

  navigator.clipboard.writeText(prompt.template).then(() => {
    showToast(`📋 '${prompt.title.split(': ')[1] || prompt.title}' 프롬프트가 복사되었습니다!`);
  }).catch(err => {
    console.error('클립보드 복사 실패:', err);
    showToast('❌ 복사에 실패했습니다. 직접 복사해주세요.');
  });
};

// --- 토스트 메시지 팝업 ---
let toastTimeout;
function showToast(message) {
  toastEl.querySelector('span').textContent = message;
  toastEl.classList.add('show');
  
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2500);
}

// --- AI 서비스 리스트 필터링 및 렌더링 ---
function renderServices() {
  const filtered = aiServices.filter(service => {
    const matchesCategory = (currentCategory === 'all' || service.category === currentCategory);
    
    const matchesSearch = !searchQuery || 
      service.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      service.shortDesc.toLowerCase().includes(searchQuery.toLowerCase()) ||
      service.longDesc.toLowerCase().includes(searchQuery.toLowerCase()) ||
      service.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (aiCategories[service.category] && aiCategories[service.category].toLowerCase().includes(searchQuery.toLowerCase()));
      
    const matchesQuickTag = !selectedQuickTag || service.tags.includes(selectedQuickTag);

    return matchesCategory && matchesSearch && matchesQuickTag;
  });

  const categoryLabel = currentCategory === 'all' ? '전체 AI' : aiCategories[currentCategory].split(' (')[0];
  currentCategoryTitle.textContent = selectedQuickTag ? `${selectedQuickTag} 모아보기` : categoryLabel;
  serviceCountText.textContent = `검색 결과: 총 ${filtered.length}개`;

  if (filtered.length === 0) {
    servicesGrid.innerHTML = `
      <div class="no-results" style="grid-column: 1 / -1;">
        <div class="no-results-icon">💡</div>
        <h3 class="no-results-title">검색 결과가 없습니다</h3>
        <p class="no-results-desc">검색어나 선택된 태그를 확인하거나, 다른 카테고리를 선택해보세요.</p>
      </div>
    `;
    return;
  }

  let servicesHtml = '';
  filtered.forEach(service => {
    const tagsHtml = service.tags.map(tag => `<span class="service-tag">${tag}</span>`).join('');
    const badgeHtml = service.badgeClass ? `<span class="card-badge ${service.badgeClass}">${getBadgeLabel(service.badgeClass)}</span>` : '';

    servicesHtml += `
      <article class="service-card" style="--service-color: ${service.color}">
        <div class="card-top">
          <div class="card-header-flex">
            <h3 class="service-name">${service.name}</h3>
            ${badgeHtml}
          </div>
          <p class="service-short-desc">${service.shortDesc}</p>
          <p class="service-long-desc">${service.longDesc}</p>
        </div>
        <div class="card-bottom">
          <div class="service-tags">
            ${tagsHtml}
          </div>
          <a href="${service.url}" target="_blank" rel="noopener noreferrer" class="visit-btn">
            바로가기
          </a>
        </div>
      </article>
    `;
  });

  servicesGrid.innerHTML = servicesHtml;
}

function getBadgeLabel(badgeClass) {
  switch (badgeClass) {
    case 'popular': return '인기 🔥';
    case 'pro': return '강력 ⚡';
    case 'easy': return '초보 👍';
    case 'new': return '신규 ✨';
    default: return '';
  }
}

// --- 이벤트 리스너 설정 ---
function setupEventListeners() {
  themeToggleBtn.addEventListener('click', toggleTheme);

  // 실시간 검색
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim();
    if (searchQuery) {
      searchClearBtn.style.display = 'block';
    } else {
      searchClearBtn.style.display = 'none';
    }
    renderServices();
  });

  // 검색 초기화 (X)
  searchClearBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    searchClearBtn.style.display = 'none';
    renderServices();
    searchInput.focus();
  });

  // 검색 버튼 클릭
  searchBtn.addEventListener('click', () => {
    searchQuery = searchInput.value.trim();
    renderServices();
  });

  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      searchQuery = searchInput.value.trim();
      renderServices();
    }
  });

  // 퀵 필터 태그 클릭
  quickTagBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tag = btn.getAttribute('data-tag');
      
      if (btn.classList.contains('active')) {
        btn.classList.remove('active');
        selectedQuickTag = '';
      } else {
        quickTagBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedQuickTag = tag;
      }
      renderServices();
    });
  });

  // AI 서비스 카테고리 클릭
  categoryList.addEventListener('click', (e) => {
    const btn = e.target.closest('.category-item-btn');
    if (!btn) return;

    const allBtns = categoryList.querySelectorAll('.category-item-btn');
    allBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    currentCategory = btn.getAttribute('data-category');
    
    if (window.innerWidth < 1024) {
      document.querySelector('.link-grid-area').scrollIntoView({ behavior: 'smooth' });
    }

    renderServices();
  });

  // 프롬프트 카테고리 탭 클릭
  promptTabsContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('.prompt-tab-btn');
    if (!btn) return;

    const allBtns = promptTabsContainer.querySelectorAll('.prompt-tab-btn');
    allBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    currentPromptCategory = btn.getAttribute('data-prompt-category');
    promptVisibleCount = 8; // 카테고리 변경 시 초기 노출 개수 리셋
    renderPromptHelper();
  });

  // 프롬프트 더보기 버튼 클릭
  promptMoreBtn.addEventListener('click', () => {
    promptVisibleCount += PROMPT_PAGE_SIZE;
    renderPromptHelper();
  });
}
