const { createHash } = require('crypto');
exports.avatar = email => 'https://www.gravatar.com/avatar/' + createHash('md5').update(email.trim().toLowerCase()).digest('hex');
