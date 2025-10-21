import React, { useState } from "react";
import { auth, db, storage } from "../firebaseConfig";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useNavigate } from "react-router-dom";
import "./NewPost.css";

export default function NewPost() {
  const [postType, setPostType] = useState("article");
  const [title, setTitle] = useState("");
  const [abstract, setAbstract] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const navigate = useNavigate();

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    setSelectedFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!auth.currentUser) {
      alert("Please log in to create a post");
      return;
    }

    console.log("Current user:", auth.currentUser.uid, auth.currentUser.email);

    // Validate required fields
    if (!title.trim() || !abstract.trim() || !content.trim()) {
      alert("Please fill in all required fields (Title, Abstract, and Content)");
      return;
    }

    setIsUploading(true);
    let imageUrl = "";

    try {
      console.log("Starting post creation...");
      
      // Upload image if selected (skip if CORS error)
      if (selectedFile) {
        try {
          console.log("Uploading image:", selectedFile.name);
          const imageRef = ref(storage, `post-images/${Date.now()}-${selectedFile.name}`);
          await uploadBytes(imageRef, selectedFile);
          imageUrl = await getDownloadURL(imageRef);
          console.log("Image uploaded successfully:", imageUrl);
        } catch (uploadError) {
          console.warn("Image upload failed (likely CORS issue):", uploadError);
          alert("Image upload failed due to CORS policy. Posting without image. Please check Firebase Storage configuration.");
          imageUrl = ""; // Continue without image
        }
      }

      // Save post to Firestore
      const postData = {
        type: postType,
        title: title.trim(),
        abstract: abstract.trim(),
        content: content.trim(),
        tags: tags.split(",").map(tag => tag.trim()).filter(tag => tag),
        imageUrl,
        authorId: auth.currentUser.uid,
        authorName: auth.currentUser.displayName || auth.currentUser.email,
        createdAt: serverTimestamp(),
        likes: 0,
        comments: []
      };

      console.log("Saving post to Firestore:", postData);
      const docRef = await addDoc(collection(db, "posts"), postData);
      console.log("Post saved with ID:", docRef.id);
      
      alert(`${postType === "article" ? "Article" : "Question"} posted successfully!`);
      
      // Reset form
      setTitle("");
      setAbstract("");
      setContent("");
      setTags("");
      setSelectedFile(null);
      
      navigate("/coffee-community");
    } catch (error) {
      console.error("Error creating post:", error);
      alert(`Error creating post: ${error.message}. Please try again.`);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="new-post-container">
      <div className="new-post-wrapper">
        <h1 className="page-title">New Post</h1>
        
        <div className="post-type-selection">
          <label>Select Post Type:</label>
          <div className="radio-group">
            <label className="radio-label">
              <input
                type="radio"
                name="postType"
                value="question"
                checked={postType === "question"}
                onChange={(e) => setPostType(e.target.value)}
              />
              Question
            </label>
            <label className="radio-label">
              <input
                type="radio"
                name="postType"
                value="article"
                checked={postType === "article"}
                onChange={(e) => setPostType(e.target.value)}
              />
              Article
            </label>
          </div>
        </div>

        <h2 className="section-heading">
          What do you want to {postType === "question" ? "ask" : "share"}?
        </h2>

        <p className="conditional-note">
          This section is designed based on the type of the post. It could be developed by conditional rendering. 
          For an {postType === "article" ? "article" : "question"}, the following section would be appeared.
        </p>

        <form onSubmit={handleSubmit} className="post-form">
          <div className="form-group">
            <label htmlFor="title">Title</label>
            <input
              type="text"
              id="title"
              placeholder="Enter a descriptive title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          {/* Temporarily disabled image upload due to CORS issue */}
          {false && (
            <div className="form-group">
              <label>Add an image:</label>
              <div className="image-upload-section">
                <input
                  type="file"
                  id="image-upload"
                  accept="image/*"
                  onChange={handleFileSelect}
                  style={{ display: "none" }}
                />
                <div className="file-input-group">
                  <input
                    type="text"
                    placeholder={selectedFile ? selectedFile.name : "No file selected"}
                    readOnly
                    className="file-display"
                  />
                  <button
                    type="button"
                    onClick={() => document.getElementById("image-upload").click()}
                    className="browse-btn"
                  >
                    Browse
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="abstract">Abstract</label>
            <textarea
              id="abstract"
              placeholder="Enter a 1-paragraph abstract"
              value={abstract}
              onChange={(e) => setAbstract(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="content">
              {postType === "article" ? "Article Text" : "Question Details"}
            </label>
            <textarea
              id="content"
              placeholder={
                postType === "article" 
                  ? "Enter a 1-paragraph abstract" 
                  : "Provide more details about your question"
              }
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="tags">Tags</label>
            <input
              type="text"
              id="tags"
              placeholder="Please add up to 3 tags to describe what your article is about e.g., Coffee, Brewing, Deakin"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="post-btn" disabled={isUploading}>
              {isUploading ? "Posting..." : "Post"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
