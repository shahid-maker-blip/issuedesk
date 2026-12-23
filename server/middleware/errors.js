export function notFound(req, res) {
  res.status(404).json({ message: `No route for ${req.method} ${req.path}` });
}

// Express 5 sends errors from async routes here automatically
export function errorHandler(error, req, res, next) {
  if (error.name === 'ValidationError') {
    const message = Object.values(error.errors).map((e) => e.message).join('. ');
    return res.status(400).json({ message });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid value in the request' });
  }
  if (error.code === 11000) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'The request body is not valid JSON' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'The request is too large' });
  }

  console.error(error);
  res.status(500).json({ message: 'Something went wrong on the server' });
}
