const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

let users = [];
let posts = [];
let nextUserId = 1;
let nextPostId = 1;

function findUserByName(name) {
  return users.find((user) => user.name.toLowerCase() === String(name).toLowerCase());
}

function attachPostToUser(post, user) {
  if (!user) {
    return null;
  }
  const postCopy = {
    id: post.id,
    title: post.title,
    product: {
      description: post.product.description,
      price: post.product.price,
      category: post.product.category
    },
    author: {
      id: post.author.id,
      name: post.author.name
    },
    createdAt: post.createdAt
  };
  user.posts.push(postCopy);
  return user;
}

function attachExistingPostsToUser(user) {
  const userPosts = posts.filter(
    (post) => post.author?.name.toLowerCase() === user.name.toLowerCase()
  );
  user.posts = userPosts.map((post) => ({
    id: post.id,
    title: post.title,
    product: {
      description: post.product.description,
      price: post.product.price,
      category: post.product.category
    },
    author: {
      id: post.author.id,
      name: post.author.name
    },
    createdAt: post.createdAt
  }));
}

app.get('/', (req, res) => {
  res.json({ message: 'REST API is running. Use /users and /posts endpoints.' });
});

app.get('/users', (req, res) => {
  res.json(users);
});

app.get('/users/:id', (req, res) => {
  const user = users.find((item) => item.id === Number(req.params.id));
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  res.json(user);
});

app.post('/users', (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required' });
  }
  const exists = users.some((item) => item.name.toLowerCase() === String(name).toLowerCase());
  if (exists) {
    return res.status(409).json({ error: 'User with this name already exists' });
  }
  const userObj = {
    id: nextUserId++,
    name,
    email,
    posts: []
  };
  users.push(userObj);
  attachExistingPostsToUser(userObj);
  res.status(201).json(userObj);
});

app.put('/users/:id', (req, res) => {
  const user = users.find((item) => item.id === Number(req.params.id));
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  const { name, email } = req.body;
  if (name) user.name = name;
  if (email) user.email = email;
  res.json(user);
});

app.delete('/users/:id', (req, res) => {
  const index = users.findIndex((item) => item.id === Number(req.params.id));
  if (index === -1) {
    return res.status(404).json({ error: 'User not found' });
  }
  const deleted = users.splice(index, 1)[0];
  posts = posts.filter((post) => post.author?.name.toLowerCase() !== deleted.name.toLowerCase());
  res.json({ message: 'User deleted', user: deleted });
});

app.get('/posts', (req, res) => {
  res.json(posts);
});

app.get('/posts/:id', (req, res) => {
  const post = posts.find((item) => item.id === Number(req.params.id));
  if (!post) {
    return res.status(404).json({ error: 'Post not found' });
  }
  res.json(post);
});

app.post('/posts', (req, res) => {
  const { title, description, price, category, authorName } = req.body;
  if (!title || !description || !price || !authorName) {
    return res.status(400).json({ error: 'Title, description, price and authorName are required' });
  }

  const newPost = {
    id: nextPostId++,
    title,
    product: {
      description,
      price,
      category: category || 'general'
    },
    author: {
      name: authorName
    },
    createdAt: new Date().toISOString()
  };

  const authorUser = findUserByName(authorName);
  if (authorUser) {
    newPost.author.id = authorUser.id;
    attachPostToUser(newPost, authorUser);
  }

  posts.push(newPost);
  res.status(201).json(newPost);
});

app.put('/posts/:id', (req, res) => {
  const post = posts.find((item) => item.id === Number(req.params.id));
  if (!post) {
    return res.status(404).json({ error: 'Post not found' });
  }
  const { title, description, price, category, authorName } = req.body;
  if (title) post.title = title;
  if (description) post.product.description = description;
  if (price !== undefined) post.product.price = price;
  if (category) post.product.category = category;

  const oldAuthorName = post.author?.name;
  if (authorName && authorName !== oldAuthorName) {
    users.forEach((user) => {
      user.posts = user.posts.filter((userPost) => userPost.id !== post.id);
    });
    post.author.name = authorName;
    const authorUser = findUserByName(authorName);
    if (authorUser) {
      post.author.id = authorUser.id;
      attachPostToUser(post, authorUser);
    } else {
      delete post.author.id;
    }
  }

  res.json(post);
});

app.delete('/posts/:id', (req, res) => {
  const index = posts.findIndex((item) => item.id === Number(req.params.id));
  if (index === -1) {
    return res.status(404).json({ error: 'Post not found' });
  }
  const [deleted] = posts.splice(index, 1);
  users.forEach((user) => {
    user.posts = user.posts.filter((userPost) => userPost.id !== deleted.id);
  });
  res.json({ message: 'Post deleted', post: deleted });
});

app.listen(port, () => {
  console.log(`Server started on http://localhost:${port}`);
});
