from flask import Flask, render_template, request, jsonify
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

app = Flask(__name__)

# Load the books data
books_df = pd.read_csv('engineering_books_dataa.csv')
books_df['combined_features'] = books_df['title'] + ' ' + books_df['author']

# Initialize TF-IDF Vectorizer
tfidf = TfidfVectorizer(stop_words='english')
tfidf_matrix = tfidf.fit_transform(books_df['combined_features'])

@app.route('/')
def home():
    page = request.args.get('page', 1, type=int)
    per_page = 20
    total_pages = (len(books_df) + per_page - 1) // per_page

    if page < 1:
        page = 1
    if page > total_pages:
        page = total_pages

    books = books_df.iloc[(page-1)*per_page : page*per_page].to_dict('records')
    return render_template('index.html', books=books, page=page, total_pages=total_pages)

@app.route('/v_assistant')
def v_assistant():
    return render_template('v_assistant.html')

@app.route('/recommendations')
def recommendations():
    return render_template('recommendations.html')

@app.route('/about')
def about():
    return render_template('about.html')

@app.route('/contact')
def contact():
    return render_template('contact.html')

@app.route('/get-initial-books')
def get_initial_books():
    page = request.args.get('page', 1, type=int)
    per_page = 20
    total_pages = (len(books_df) + per_page - 1) // per_page

    if page < 1:
        page = 1
    if page > total_pages:
        page = total_pages

    books = books_df.iloc[(page-1)*per_page : page*per_page].to_dict('records')
    
    return jsonify({
        'books': books,
        'total_pages': total_pages
    })

@app.route('/search-suggestions')
def search_suggestions():
    query = request.args.get('query', '').lower().strip()
    if not query or len(query) < 2:
        return jsonify([])
    
    try:
        # Search in both title and author
        mask = (books_df['title'].str.lower().str.contains(query)) | \
               (books_df['author'].str.lower().str.contains(query))
        results = books_df[mask].head(5)[['title', 'author', 'image_url']].to_dict('records')
        
        # Clean image URLs
        for book in results:
            if pd.isna(book['image_url']) or book['image_url'] == 'nan':
                book['image_url'] = None
        
        return jsonify(results)
    except Exception as e:
        print(f"Error in search-suggestions: {str(e)}")
        return jsonify([])

@app.route('/search-books')
def search_books():
    query = request.args.get('query', '').lower().strip()
    if not query:
        return jsonify([])
    
    try:
        # Search in both title and author with case-insensitive matching
        mask = (books_df['title'].str.lower().str.contains(query)) | \
               (books_df['author'].str.lower().str.contains(query))
        results = books_df[mask].head(20)[['title', 'author', 'image_url']].to_dict('records')
        
        # Clean image URLs
        for book in results:
            if pd.isna(book['image_url']) or book['image_url'] == 'nan':
                book['image_url'] = None
        
        return jsonify(results)
    except Exception as e:
        print(f"Error in search-books: {str(e)}")
        return jsonify([])

@app.route('/recommend', methods=['POST'])
def recommend():
    book_title = request.form.get('title')
    if not book_title:
        return jsonify([])
    try:
        idx = books_df[books_df['title'] == book_title].index[0]
    except:
        return jsonify([])
    cosine_sim = cosine_similarity(tfidf_matrix[idx], tfidf_matrix)
    similar_books = list(enumerate(cosine_sim[0]))
    similar_books = sorted(similar_books, key=lambda x: x[1], reverse=True)[1:6]
    recommended_books = []
    for i, score in similar_books:
        book = books_df.iloc[i]
        recommended_books.append({
            'title': book['title'],
            'author': book['author'],
            'image_url': book['image_url'] if pd.notna(book['image_url']) else None
        })
    return jsonify(recommended_books)

if __name__ == '__main__':
    app.run(debug=True)