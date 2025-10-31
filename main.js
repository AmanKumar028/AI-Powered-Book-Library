main.js

document.addEventListener('DOMContentLoaded', function() {
    const homeSearch = document.getElementById('home-search');
    const homeSearchBtn = document.getElementById('home-search-btn');
    const homeSearchResults = document.getElementById('home-search-results');
    const booksGrid = document.getElementById('books-grid');
    let currentPage = parseInt(new URLSearchParams(window.location.search).get('page')) || 1;

    function loadBooks(page) {
        currentPage = page;
        fetch(`/get-initial-books?page=${page}`)
            .then(response => response.json())
            .then(books => {
                displayBooks(books);
                updatePaginationUI();
            });
    }

    function displayBooks(books) {
        booksGrid.innerHTML = '';
        if (books.length === 0) {
            booksGrid.innerHTML = '<div class="no-books">No books found</div>';
            return;
        }
        books.forEach(book => {
            const bookCard = document.createElement('div');
            bookCard.className = 'book-card';
            bookCard.innerHTML = `
                <div class="book-image">
                    ${book.image_url && book.image_url !== 'nan' ? 
                        `<img src="${book.image_url}" alt="${book.title}">` : 
                        '<div class="book-emoji">📚</div>'}
                </div>
                <div class="book-info">
                    <h3>${book.title}</h3>
                    <p class="author">${book.author}</p>
                </div>
            `;
            booksGrid.appendChild(bookCard);
        });
    }

    function updatePaginationUI() {
        const paginationLinks = document.querySelectorAll('.page-link');
        const currentPageDisplay = document.querySelector('.current-page');
        const totalPages = parseInt(currentPageDisplay.textContent.split(' of ')[1]);

        if (paginationLinks[0]) {
            paginationLinks[0].href = `/?page=${currentPage - 1}`;
            paginationLinks[0].style.display = currentPage > 1 ? 'inline-block' : 'none';
        }

        if (paginationLinks[1]) {
            paginationLinks[1].href = `/?page=${currentPage + 1}`;
            paginationLinks[1].style.display = currentPage < totalPages ? 'inline-block' : 'none';
        }

        currentPageDisplay.textContent = `Page ${currentPage} of ${totalPages}`;
    }

    document.querySelector('.pagination').addEventListener('click', function(e) {
        if (e.target.classList.contains('page-link')) {
            e.preventDefault();
            const newPage = e.target.classList.contains('prev') ? currentPage - 1 : currentPage + 1;
            window.history.pushState({ page: newPage }, '', `/?page=${newPage}`);
            loadBooks(newPage);
        }
    });

    window.addEventListener('popstate', function(e) {
        const page = e.state?.page || 1;
        loadBooks(page);
    });

  homeSearch.addEventListener('input', function() {
        const query = homeSearch.value.trim();
        if (query.length < 2) {
            homeSearchResults.innerHTML = '';
            homeSearchResults.style.display = 'none';
            loadBooks(currentPage); // Reload books when search is cleared
            return;
        }
        
        fetch(`/search-suggestions?query=${encodeURIComponent(query)}`)
            .then(response => response.json())
            .then(suggestions => {
                homeSearchResults.innerHTML = '';
                if (suggestions && suggestions.length > 0) {
                    suggestions.forEach(book => {
                        const resultItem = document.createElement('div');
                        resultItem.className = 'search-result-item';
                        resultItem.textContent = book.title;
                        resultItem.addEventListener('click', function() {
                            homeSearch.value = book.title;
                            homeSearchResults.innerHTML = '';
                            homeSearchResults.style.display = 'none';
                            performSearch(book.title);
                        });
                        homeSearchResults.appendChild(resultItem);
                    });
                    homeSearchResults.style.display = 'block';
                } else {
                    homeSearchResults.style.display = 'none';
                }
            });
    });

    function performSearch(query) {
        if (!query) {
            loadBooks(currentPage);
            return;
        }
        
        fetch(`/search-books?query=${encodeURIComponent(query)}`)
            .then(response => response.json())
            .then(books => {
                booksGrid.innerHTML = '';
                if (books.length === 0) {
                    booksGrid.innerHTML = '<div class="no-books">No books found</div>';
                } else {
                    books.forEach(book => {
                        const bookCard = document.createElement('div');
                        bookCard.className = 'book-card';
                        bookCard.innerHTML = `
                            <div class="book-image">
                                ${book.image_url && book.image_url !== 'nan' ? 
                                    `<img src="${book.image_url}" alt="${book.title}">` : 
                                    '<div class="book-emoji">📚</div>'}
                            </div>
                            <div class="book-info">
                                <h3>${book.title}</h3>
                                <p class="author">${book.author}</p>
                            </div>
                        `;
                        booksGrid.appendChild(bookCard);
                    });
                }
                homeSearchResults.style.display = 'none';
                // Don't hide pagination - just reset it to page 1
                currentPage = 1;
                updatePaginationUI();
            });
    }

    homeSearchBtn.addEventListener('click', function() {
        const query = homeSearch.value.trim();
        performSearch(query);
    });

    homeSearch.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            const query = homeSearch.value.trim();
            performSearch(query);
        }
    });

    loadBooks(currentPage);
});