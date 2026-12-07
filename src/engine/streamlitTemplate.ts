export const STREAMLIT_PYTHON_SOURCE = `"""
PrismPicks — Python / Pandas / Scikit-Learn / Streamlit Companion App
Run locally:
  pip install streamlit pandas scikit-learn
  streamlit run recommender_streamlit.py
"""
import pandas as pd
import streamlit as st
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

st.set_page_config(page_title="PrismPicks Recommender", layout="wide")

MOOD_KEYWORDS = {
    "Focused": "precision minimal systems ambient logic contemplative craft deep",
    "Uplifted": "luminous wonder kinetic euphoric triumph warmth hope bright",
    "Melancholic": "memory bittersweet longing rain intimate soul nostalgia poetic",
    "Adventurous": "cosmos expedition survival horizon discovery epic odyssey frontier",
    "Cozy": "gentle warm analog wonder sanctuary calm lofi nostalgia",
    "Curious": "mystery linguistics time cognition labyrinth philosophy science puzzle",
}

DATA = [
    {"title": "Interstellar", "type": "Movie", "creator": "Christopher Nolan", "genres": "Sci-Fi Drama", "moods": "Adventurous Melancholic", "source": "IMDb Top 250 / RogerEbert", "rating": 4.8, "tokens": "cosmos expedition time family survival odyssey science epic"},
    {"title": "Past Lives", "type": "Movie", "creator": "Celine Song", "genres": "Drama Romance", "moods": "Melancholic Cozy", "source": "Rotten Tomatoes 95% / Criterion", "rating": 4.7, "tokens": "memory longing intimate bittersweet poetic destiny dialogue warm"},
    {"title": "Arrival", "type": "Movie", "creator": "Denis Villeneuve", "genres": "Sci-Fi Mystery", "moods": "Curious Focused", "source": "Sight & Sound / Metacritic", "rating": 4.8, "tokens": "linguistics time mystery contemplative science memory puzzle deep"},
    {"title": "A Love Supreme", "type": "Music", "creator": "John Coltrane Quartet", "genres": "Jazz", "moods": "Focused Uplifted", "source": "Rolling Stone 500 / Library of Congress", "rating": 4.9, "tokens": "jazz craft soul deep contemplative rhythm hope analog"},
    {"title": "Random Access Memories", "type": "Music", "creator": "Daft Punk", "genres": "Synthwave Indie", "moods": "Uplifted Adventurous", "source": "Grammy Winner / Pitchfork 8.8", "rating": 4.8, "tokens": "analog luminous kinetic euphoric craft warm bright rhythm"},
    {"title": "Modal Soul", "type": "Music", "creator": "Nujabes", "genres": "Lo-Fi Jazz", "moods": "Cozy Focused", "source": "RateYourMusic / Bandcamp", "rating": 4.9, "tokens": "lofi gentle warm calm jazz analog sanctuary nostalgia"},
    {"title": "Piranesi", "type": "Book", "creator": "Susanna Clarke", "genres": "Speculative Mystery", "moods": "Curious Cozy", "source": "Women's Prize / NYT Notable", "rating": 4.7, "tokens": "labyrinth mystery wonder gentle sanctuary puzzle memory poetic"},
    {"title": "The Alignment Problem", "type": "Book", "creator": "Brian Christian", "genres": "Science Philosophy", "moods": "Curious Focused", "source": "New Yorker / Goodreads Science", "rating": 4.6, "tokens": "science systems logic philosophy cognition precision deep tech"},
]

df = pd.DataFrame(DATA)
df["corpus"] = df["genres"] + " " + df["moods"] + " " + df["tokens"]

st.title("PrismPicks — Mood & Media Recommender")
mood = st.sidebar.selectbox("Current Mood", list(MOOD_KEYWORDS.keys()))
media_filter = st.sidebar.multiselect("Media Types", ["Movie", "Music", "Book"], default=["Movie", "Music", "Book"])

vectorizer = TfidfVectorizer()
tfidf_matrix = vectorizer.fit_transform(df["corpus"])
query_vec = vectorizer.transform([f"{mood} {MOOD_KEYWORDS[mood]}"])
df["similarity"] = cosine_similarity(query_vec, tfidf_matrix).flatten()

filtered = df[df["type"].isin(media_filter)].sort_values(by=["similarity", "rating"], ascending=False)
st.dataframe(filtered[["title", "type", "creator", "genres", "source", "rating", "similarity"]], use_container_width=True)
`;
