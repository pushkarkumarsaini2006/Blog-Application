const BlogPost = require("../models/BlogPost");
const mongoose = require("mongoose");
const {
  syncPostTypeMirrors,
  deletePostTypeMirrors,
} = require("../utils/postTypeMirrorSync");
const { getContentModerationResult } = require("../utils/contentModeration");

const generateSlug = (value = "") =>
  value
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "");

const getUniqueSlug = async (baseTitle) => {
  const baseSlug = generateSlug(baseTitle) || `post-${Date.now()}`;
  let slug = baseSlug;
  let count = 1;

  while (await BlogPost.exists({ slug })) {
    slug = `${baseSlug}-${count}`;
    count += 1;
  }

  return slug;
};

// @desc    Create a new blog post
// @route   POST /api/posts
// @access  Private (Admin only)
const createPost = async (req, res) => {
  try {
    const {
      title,
      postType,
      content,
      coverImageUrl,
      tags,
      isDraft,
      generatedByAI,
    } =
      req.body;

    if (postType && postType !== "blog") {
      return res.status(400).json({
        message: "Only blog posts can be created through the authoring interface.",
      });
    }

    const normalizedPostType = "blog";
    const normalizedTitle = (title || "").trim();
    if (!normalizedTitle) {
      return res.status(400).json({ message: "A blog post title is required." });
    }

    const slug = await getUniqueSlug(normalizedTitle);

    const newPost = new BlogPost({
      title: normalizedTitle,
      slug,
      postType: normalizedPostType,
      content,
      coverImageUrl,
      tags: Array.isArray(tags) ? tags : [],
      author: req.user._id,
      isDraft,
      generatedByAI,
    });

    if (!isDraft) {
      const moderation = getContentModerationResult(`${normalizedTitle} ${content}`);
      if (!moderation.allowed) {
        return res.status(400).json({
          message: "Post contains disallowed content.",
          details: moderation.issues,
        });
      }
    }

    await newPost.save();

    try {
      await syncPostTypeMirrors(newPost);
    } catch (syncError) {
      console.error("Mirror sync failed after create:", syncError.message);
    }

    res.status(201).json(newPost);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to create post", error: err.message });
  }
};

// @desc    Update an existing blog post
// @route   PUT /api/posts/:id
// @access  Private (Author or Admin)
const updatePost = async (req, res) => {
  try {
    const post = await BlogPost.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    if (post.postType !== "blog") {
      return res.status(403).json({
        message: "Automated news and thought posts cannot be edited here.",
      });
    }

    if (
      post.author.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res
        .status(403)
        .json({ message: "Not authorized to update this post" });
    }

    const updatedData = req.body;
    const previousType = post.postType;
    if (updatedData.postType && updatedData.postType !== "blog") {
      return res.status(400).json({
        message: "Post type cannot be changed from blog.",
      });
    }
    updatedData.postType = "blog";

    if (!updatedData.isDraft) {
      const moderation = getContentModerationResult(`${updatedData.title || post.title} ${updatedData.content || post.content}`);
      if (!moderation.allowed) {
        return res.status(400).json({
          message: "Post contains disallowed content.",
          details: moderation.issues,
        });
      }
    }
    if (updatedData.title) {
      updatedData.slug = updatedData.title
        .toLowerCase()
        .replace(/ /g, "-")
        .replace(/[^\w-]+/g, "");
    }

    const updatedPost = await BlogPost.findByIdAndUpdate(
      req.params.id,
      updatedData,
      { new: true }
    );

    try {
      await syncPostTypeMirrors(updatedPost, previousType);
    } catch (syncError) {
      console.error("Mirror sync failed after update:", syncError.message);
    }

    res.json(updatedPost);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Server Error", error: err.message });
  }
};

// @desc    Delete a blog post
// @route   DELETE /api/posts/:id
// @access  Private (Author or Admin)
const deletePost = async (req, res) => {
 try {
    const post = await BlogPost.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    if (post.postType !== "blog") {
      return res.status(403).json({
        message: "Automated news and thought posts cannot be deleted here.",
      });
    }

    if (
      post.author.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res
        .status(403)
        .json({ message: "Not authorized to delete this post" });
    }

    const sourcePostId = post._id;

    await post.deleteOne();

    try {
      await deletePostTypeMirrors(sourcePostId);
    } catch (syncError) {
      console.error("Mirror cleanup failed after delete:", syncError.message);
    }

    res.json({ message: "Post deleted" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Server Error", error: err.message });
  }
};

// @desc    Get blog posts by status (all, published, or draft) and include counts
// @route   GET /api/posts?status=published|draft|all&page=1
// @access  Public
const getAllPosts = async (req, res) => {
  try {
    const status = req.query.status || "published";
    const postType = req.query.postType;
    const random = req.query.random === "true";
    const randomLimit = Math.max(parseInt(req.query.limit) || 5, 1);
    const page = parseInt(req.query.page) || 1;
    const limit = 5;
    const skip = (page - 1) * limit;

    // Determine filter for main posts response
    let filter = {};
    if (status === "published") filter.isDraft = false;
    else if (status === "draft") filter.isDraft = true;
    if (postType === "blog" || postType === "news" || postType === "thought") {
      filter.postType = postType;
    }

    if (random) {
      let posts = await BlogPost.aggregate([
        { $match: filter },
        { $sample: { size: randomLimit } },
      ]);

      posts = await BlogPost.populate(posts, {
        path: "author",
        select: "name profileImageUrl",
      });

      const countFilter =
        postType === "blog" || postType === "news" || postType === "thought"
          ? { postType }
          : {};
      const [totalCount, allCount, publishedCount, draftCount] = await Promise.all([
        BlogPost.countDocuments(filter),
          BlogPost.countDocuments(countFilter),
          BlogPost.countDocuments({ ...countFilter, isDraft: false }),
          BlogPost.countDocuments({ ...countFilter, isDraft: true }),
      ]);

      return res.json({
        posts,
        page: 1,
        totalPages: 1,
        totalCount,
        counts: {
          all: allCount,
          published: publishedCount,
          draft: draftCount,
        },
      });
    }

    // Fetch paginated posts
    const posts = await BlogPost.find(filter)
      .populate("author", "name profileImageUrl")
      .sort(
        postType === "news"
          ? { createdAt: -1, slug: 1 }
          : { updatedAt: -1, _id: -1 }
      )
      .skip(skip)
      .limit(limit);

    // Count totals for pagination and tab counts
    const countFilter =
      postType === "blog" || postType === "news" || postType === "thought"
        ? { postType }
        : {};
    const [totalCount, allCount, publishedCount, draftCount] = await Promise.all([
      BlogPost.countDocuments(filter), // for pagination of current tab
      BlogPost.countDocuments(countFilter),
      BlogPost.countDocuments({ ...countFilter, isDraft: false }),
      BlogPost.countDocuments({ ...countFilter, isDraft: true }),
    ]);

    res.json({
      posts,
      page,
      totalPages: Math.ceil(totalCount / limit),
      totalCount,
      counts: {
        all: allCount,
        published: publishedCount,
        draft: draftCount,
      },
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Server Error", error: err.message });
  }
};

// @desc    Get a single blog post by slug
// @route   GET /api/posts/:slug
// @access  Public
const getPostBySlug = async (req, res) => {
  try {
    const post = await BlogPost.findOne({ slug: req.params.slug }).populate(
      "author",
      "name profileImageUrl"
    );
    if (!post) return res.status(404).json({ message: "Post not found" });
    res.json(post);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Server Error", error: err.message });
  }
};

// @desc    Get posts by tag
// @route   GET /api/posts/tag/:tag
// @access  Public
const getPostsByTag = async (req, res) => {
  try {
    const postType = req.query.postType;
    const filter = {
      tags: req.params.tag,
      isDraft: false,
    };
    if (postType === "blog" || postType === "news" || postType === "thought") {
      filter.postType = postType;
    }

    const posts = await BlogPost.find({
      ...filter,
    }).populate("author", "name profileImageUrl");
    res.json(posts);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Server Error", error: err.message });
  }
};

// @desc    Search posts by title or content
// @route   GET /api/posts/search?q=keyword
// @access  Public
const searchPosts = async (req, res) => {
  try {
    const q = req.query.q;
    const postType = req.query.postType;
    const filter = {
      isDraft: false,
      $or: [
        { title: { $regex: q, $options: "i" } },
        { content: { $regex: q, $options: "i" } },
      ],
    };
    if (postType === "blog" || postType === "news" || postType === "thought") {
      filter.postType = postType;
    }

    const posts = await BlogPost.find({
      ...filter,
    }).populate("author", "name profileImageUrl");
    res.json(posts);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Server Error", error: err.message });
  }
};

// @desc    Increment post view count
// @route   PUT /api/posts/:id/view
// @access  Public
const incrementView = async (req, res) => {
  try {
    await BlogPost.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });
    res.json({ message: "View count incremented" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Server Error", error: err.message });
  }
};

// @desc    Like a post
// @route   PUT /api/posts/:id/like
// @access  Public
const likePost = async (req, res) => {
  try {
    await BlogPost.findByIdAndUpdate(req.params.id, { $inc: { likes: 1 } });
    res.json({ message: "Like added" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Server Error", error: err.message });
  }
};

// @desc    Get top trending posts
// @route   GET /api/posts/trending
// @access  Private
const getTopPosts = async (req, res) => {
  try {
    const postType = req.query.postType;
    const filter = { isDraft: false };
    if (postType === "blog" || postType === "news" || postType === "thought") {
      filter.postType = postType;
    }

    // Top performing posts
    const posts = await BlogPost.find(filter)
      .sort({ views: -1, likes: -1 })
      .limit(5);

    res.json(posts);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Server Error", error: err.message });
  }
};

module.exports = {
  createPost,
  updatePost,
  deletePost,
  getAllPosts,
  getPostBySlug,
  getPostsByTag,
  searchPosts,
  incrementView,
  likePost,
  getTopPosts,
};
