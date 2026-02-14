document.addEventListener('DOMContentLoaded', async () => {
    // Initialize AOS
    AOS.init({
        duration: 800,
        offset: 100,
        once: true
    });

    // Initialize Particles.js
    if (document.getElementById('particles-js')) {
        particlesJS('particles-js', {
            particles: {
                number: { value: 80, density: { enable: true, value_area: 800 } },
                color: { value: "#667eea" },
                shape: { type: "circle" },
                opacity: { value: 0.2, random: false },
                size: { value: 3, random: true },
                line_linked: { enable: true, distance: 150, color: "#667eea", opacity: 0.2, width: 1 },
                move: { enable: true, speed: 2, direction: "none", random: false, straight: false, out_mode: "out", bounce: false }
            },
            interactivity: {
                detect_on: "canvas",
                events: { onhover: { enable: true, mode: "grab" }, onclick: { enable: true, mode: "push" }, resize: true },
                modes: { grab: { distance: 140, line_linked: { opacity: 0.5 } }, push: { particles_nb: 4 } }
            },
            retina_detect: true
        });
    }

    // Design Data (Dynamic)
    let designs = [];
    let currentDesignIndex = 0;

    const galleryGrid = document.getElementById('galleryGrid');
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    const filterLinks = document.querySelectorAll('.filter-list li');
    const modal = document.getElementById('designModal');
    const modalImg = document.getElementById('modalImg');
    const modalTitle = document.getElementById('modalTitle');
    const modalCategory = document.getElementById('modalCategory');
    const closeBtn = document.querySelector('.modal-close');
    const toast = document.getElementById('toast');

    // Fetch Designs from API
    async function fetchDesigns() {
        try {
            const res = await fetch('/api/designs');
            designs = await res.json();
            renderGallery();
            updateStats();
        } catch (err) {
            console.error('Error fetching designs:', err);
        }
    }

    // Update Stats from API
    async function updateStats() {
        try {
            const res = await fetch('/api/stats');
            const data = await res.json();
            const counters = document.querySelectorAll('.counter');

            counters.forEach(c => {
                const target = c.getAttribute('data-target');
                if (target === "500") c.setAttribute('data-target', data.totalDesigns);
                if (target === "10000") c.setAttribute('data-target', data.totalDownloads);
            });
            // Re-trigger observer if needed or just start counter
            startCounter();
        } catch (err) {
            console.error('Error updating stats:', err);
        }
    }

    // Rendering Gallery
    function renderGallery(filter = 'all', searchQuery = '') {
        if (!galleryGrid) return;
        galleryGrid.innerHTML = '';

        const filtered = designs.filter(d => {
            const matchesFilter = filter === 'all' || d.category.toLowerCase() === filter.toLowerCase();
            const matchesSearch = d.title.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesFilter && matchesSearch;
        });

        if (filtered.length === 0) {
            galleryGrid.innerHTML = `
                <div class="no-results" style="grid-column: 1/-1; text-align: center; padding: 50px;">
                    <i class="fas fa-search" style="font-size: 50px; color: #ddd; margin-bottom: 20px; display: block;"></i>
                    <h3>No results found</h3>
                    <p>Try searching for something else or explore our categories.</p>
                </div>
            `;
            return;
        }

        filtered.forEach((design, index) => {
            const card = document.createElement('div');
            card.className = 'design-card';
            card.setAttribute('data-aos', 'fade-up');
            card.setAttribute('data-aos-delay', (index % 4) * 100);

            card.innerHTML = `
                <div class="category-badge">${design.category}</div>
                <div class="design-img">
                    <img src="/uploads/${design.filename}" alt="${design.title}" loading="lazy">
                </div>
                <div class="card-overlay">
                    <h4>${design.title}</h4>
                    <div class="card-actions">
                        <button class="action-btn at-download" onclick="downloadDesign(${design.id}, '${design.title}')">
                            <i class="fas fa-download"></i>
                        </button>
                        <button class="action-btn" onclick="openModal(${designs.indexOf(design)})">
                            <i class="fas fa-eye"></i>
                        </button>
                    </div>
                </div>
            `;
            galleryGrid.appendChild(card);
        });

        AOS.refresh();
    }

    // Filter Logic
    filterLinks.forEach(link => {
        link.addEventListener('click', () => {
            filterLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            renderGallery(link.dataset.filter, searchInput.value);
        });
    });

    // Search Logic
    if (searchBtn) {
        searchBtn.addEventListener('click', () => {
            const container = searchBtn.parentElement;
            container.classList.toggle('active');
            if (container.classList.contains('active')) {
                searchInput.focus();
            }
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const activeLink = document.querySelector('.filter-list li.active');
            const activeFilter = activeLink ? activeLink.dataset.filter : 'all';
            renderGallery(activeFilter, e.target.value);
        });
    }

    // Modal Logic
    window.openModal = function (index) {
        currentDesignIndex = index;
        const design = designs[index];
        modalImg.src = `/uploads/${design.filename}`;
        modalTitle.textContent = design.title;
        modalCategory.textContent = design.category;
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    };

    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        });
    }

    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        }
    });

    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            currentDesignIndex = (currentDesignIndex - 1 + designs.length) % designs.length;
            openModal(currentDesignIndex);
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            currentDesignIndex = (currentDesignIndex + 1) % designs.length;
            openModal(currentDesignIndex);
        });
    }

    // Download Tracking
    window.downloadDesign = function (id, title) {
        window.location.href = `/api/download/${id}`;
        showToast(`" ${title} " download started!`);
        setTimeout(updateStats, 2000); // Refresh stats after download
    };

    const modalDownloadBtn = document.getElementById('modalDownloadBtn');
    if (modalDownloadBtn) {
        modalDownloadBtn.addEventListener('click', () => {
            const d = designs[currentDesignIndex];
            downloadDesign(d.id, d.title);
        });
    }

    function showToast(message) {
        if (!toast) return;
        toast.querySelector('span').textContent = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    // Stats Counter
    const counters = document.querySelectorAll('.counter');
    const speed = 200;

    function startCounter() {
        const countersToAnim = document.querySelectorAll('.counter');
        countersToAnim.forEach(counter => {
            const updateCount = () => {
                const target = +counter.getAttribute('data-target');
                const count = +counter.innerText.replace(/[+%]/g, '');
                const inc = target / speed;

                if (count < target) {
                    counter.innerText = Math.ceil(count + inc);
                    setTimeout(updateCount, 1);
                } else {
                    counter.innerText = target + (target == 100 && counter.innerText.includes('%') ? '%' : '+');
                }
            };
            updateCount();
        });
    };

    // Navbar Scroll Effect
    const navbar = document.getElementById('navbar');
    window.addEventListener('scroll', () => {
        if (navbar) {
            if (window.scrollY > 50) navbar.classList.add('scrolled');
            else navbar.classList.remove('scrolled');
        }

        const btt = document.getElementById('backToTop');
        if (btt) {
            if (window.scrollY > 500) btt.style.display = 'block';
            else btt.style.display = 'none';
        }
    });

    const btt = document.getElementById('backToTop');
    if (btt) {
        btt.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    const hamburger = document.getElementById('hamburger');
    const navLinks = document.getElementById('navLinks');
    if (hamburger && navLinks) {
        hamburger.addEventListener('click', () => {
            navLinks.classList.toggle('active');
        });
    }

    // Intersection Observer
    const statsSection = document.querySelector('.stats');
    if (statsSection) {
        const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting) {
                updateStats();
                observer.unobserve(statsSection);
            }
        }, { threshold: 0.5 });
        observer.observe(statsSection);
    }

    // Start App
    fetchDesigns();
});
