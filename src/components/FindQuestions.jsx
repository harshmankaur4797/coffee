import React, { useState, useEffect } from "react";
import { db } from "../firebaseConfig";
import { collection, query, where, orderBy, onSnapshot, deleteDoc, doc } from "firebase/firestore";
import "./FindQuestions.css";

export default function FindQuestions() {
  const [posts, setPosts] = useState([]);
  const [filteredPosts, setFilteredPosts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [expandedPost, setExpandedPost] = useState(null);
  const [availableTags, setAvailableTags] = useState([]);
  const [contentType, setContentType] = useState("questions"); // "questions" or "articles"

  useEffect(() => {
    // Listen to posts collection based on content type
    const q = query(
      collection(db, "posts"),
      where("type", "==", contentType === "questions" ? "question" : "article"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const postsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPosts(postsData);
      setFilteredPosts(postsData);

      // Extract unique tags
      const allTags = new Set();
      postsData.forEach(post => {
        if (post.tags) {
          post.tags.forEach(tag => allTags.add(tag));
        }
      });
      setAvailableTags(Array.from(allTags));
    });

    // Clear filters when switching content types
    setSearchTerm("");
    setSelectedTag("");
    setExpandedPost(null);

    return () => unsubscribe();
  }, [contentType]);

  useEffect(() => {
    let filtered = [...posts];

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(post =>
        post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.abstract.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by tag
    if (selectedTag) {
      filtered = filtered.filter(post =>
        post.tags && post.tags.includes(selectedTag)
      );
    }

    // Sort
    if (sortBy === "oldest") {
      filtered.sort((a, b) => a.createdAt?.toDate() - b.createdAt?.toDate());
    } else if (sortBy === "newest") {
      filtered.sort((a, b) => b.createdAt?.toDate() - a.createdAt?.toDate());
    }

    setFilteredPosts(filtered);
  }, [posts, searchTerm, selectedTag, sortBy]);

  const handleDeletePost = async (postId) => {
    const confirmMessage = contentType === "questions" 
      ? "Are you sure you want to delete this question?" 
      : "Are you sure you want to delete this article?";
    
    if (window.confirm(confirmMessage)) {
      try {
        await deleteDoc(doc(db, "posts", postId));
      } catch (error) {
        console.error("Error deleting post:", error);
        alert("Error deleting post. Please try again.");
      }
    }
  };

  const toggleExpanded = (postId) => {
    setExpandedPost(expandedPost === postId ? null : postId);
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return "Unknown date";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  return (
    <div className="find-questions-container">
      <div className="find-questions-wrapper">
        <h1 className="page-title">Coffee Community</h1>
        
        {/* Content Type Toggle */}
        <div className="content-type-toggle">
          <label>View:</label>
          <div className="toggle-buttons">
            <button
              className={`toggle-btn ${contentType === "questions" ? "active" : ""}`}
              onClick={() => setContentType("questions")}
            >
              ☕ Questions
            </button>
            <button
              className={`toggle-btn ${contentType === "articles" ? "active" : ""}`}
              onClick={() => setContentType("articles")}
            >
              📝 Articles
            </button>
          </div>
        </div>

        {/* Filters Section */}
        <div className="filters-section">
          <div className="filter-group">
            <label htmlFor="search">Search {contentType === "questions" ? "Questions" : "Articles"}:</label>
            <input
              type="text"
              id="search"
              placeholder={`Search by title or description...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label htmlFor="tag-filter">Filter by Tag:</label>
            <select
              id="tag-filter"
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
            >
              <option value="">All Tags</option>
              {availableTags.map(tag => (
                <option key={tag} value={tag}>{tag}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="sort">Sort by:</label>
            <select
              id="sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        {/* Posts List */}
        <div className="questions-section">
          <h2>{contentType === "questions" ? "Community Questions" : "Community Articles"} ({filteredPosts.length})</h2>
          
          {filteredPosts.length === 0 ? (
            <div className="no-questions">
              <p>
                No {contentType} found. Be the first to {contentType === "questions" ? "ask something" : "share an article"} about coffee!
              </p>
            </div>
          ) : (
            <div className="questions-list">
              {filteredPosts.map((post) => (
                <div key={post.id} className="question-card">
                  <div className="question-header">
                    <h3 className="question-title">{post.title}</h3>
                    <div className="question-actions">
                      <button
                        className="expand-btn"
                        onClick={() => toggleExpanded(post.id)}
                      >
                        {expandedPost === post.id ? "Collapse" : "View Details"}
                      </button>
                      <button
                        className="delete-btn"
                        onClick={() => handleDeletePost(post.id)}
                        title={`Delete ${contentType === "questions" ? "question" : "article"}`}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>

                  <p className="question-description">{post.abstract}</p>

                  <div className="question-meta">
                    <div className="question-tags">
                      {post.tags && post.tags.map((tag, index) => (
                        <span key={index} className="tag">
                          ☕ {tag}
                        </span>
                      ))}
                    </div>
                    <div className="question-date">
                      📅 {formatDate(post.createdAt)}
                    </div>
                    <div className="question-author">
                      👤 {post.authorName || "Anonymous"}
                    </div>
                  </div>

                  {expandedPost === post.id && (
                    <div className="question-details">
                      <div className="details-content">
                        <h4>Full {contentType === "questions" ? "Question" : "Article"} Details:</h4>
                        <p>{post.content}</p>
                        
                        {post.imageUrl && (
                          <div className="question-image">
                            <img src={post.imageUrl} alt={`${contentType === "questions" ? "Question" : "Article"} attachment`} />
                          </div>
                        )}

                        <div className="question-stats">
                          <span>👍 {post.likes || 0} likes</span>
                          <span>💬 {post.comments?.length || 0} comments</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
