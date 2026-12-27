-- Our ROLES Table
CREATE TABLE IF NOT EXISTS roles (
	id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(30) NOT NULL UNIQUE
)AUTO_INCREMENT = 1;

-- Our USERS Table
CREATE TABLE IF NOT EXISTS users (
	id BIGINT  AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(20) NOT NULL UNIQUE,
	email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    password_version INT DEFAULT 1,
    about VARCHAR(255) DEFAULT 'Hey there! I am using the Blog App.',
    avatar_url VARCHAR(500),
    avatar_public_id VARCHAR(255),
    joined_date DATETIME(6) DEFAULT CURRENT_TIMESTAMP(6),
    is_deleted BIT(1) DEFAULT 0,
    is_banned BIT(1) DEFAULT 0,
    is_email_verified BIT(1) DEFAULT 0,
    posts_visible BIT(1) DEFAULT 1,
    comments_visible BIT(1) DEFAULT 1,
    is_visible BIT(1) DEFAULT 1,
)AUTO_INCREMENT = 10001;

-- Our Connector Table
CREATE TABLE IF NOT EXISTS users_roles (
	user_id BIGINT NOT NULL,
    role_id BIGINT NOT NULL,
    
    PRIMARY KEY (user_id, role_id),
    
    FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE CASCADE,
    
    FOREIGN KEY (role_id)
    REFERENCES roles(id)
    ON DELETE CASCADE
);

-- Our POSTS Table
CREATE TABLE IF NOT EXISTS posts (
	id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(50) NOT NULL,
    content TEXT NOT NULL,
    created_date DATETIME(6), -- as we use LocalDateTime
    edited BIT(1) DEFAULT 0,
    is_deleted BIT(1) DEFAULT 0,
    likes INT DEFAULT 1,
    last_notified_like_milestone INT DEFAULT 0,
    user_id BIGINT, -- foreign key for user_id

    --  Relationship: Many post -> 1 user
    FOREIGN KEY(user_id)
    REFERENCES users(id)
    ON DELETE SET NULL -- so that when user is deleted, its posts shouldn't be deleted
)AUTO_INCREMENT = 10001;

-- Our Comments Table
CREATE TABLE IF NOT EXISTS comments (
	id BIGINT AUTO_INCREMENT PRIMARY KEY,
	body TEXT NOT NULL,	
    created_date DATETIME(6),
    edited BIT(1) DEFAULT 0,
    is_deleted BIT(1) DEFAULT 0,
    likes INT DEFAULT 1,
    last_notified_like_milestone INT DEFAULT 0,
    user_id BIGINT, -- foreign key 1 for user_id
    post_id BIGINT NOT NULL, -- foreign key 2 for post_id
    parent_id BIGINT, -- foreign key 3 for parent_id
    
    -- Relationship: Many comment -> 1 user
    FOREIGN KEY(user_id)
    REFERENCES users(id)
    ON DELETE SET NULL, -- so that when user is deleted, its comments shouldn't be deleted
    
    --  Relationship: Many comment -> 1 post
    FOREIGN KEY(post_id)
    REFERENCES posts(id)
    ON DELETE CASCADE, -- so that when the post is deleted, its comments are also deleted
    
    -- Relationship: Many comments/replies -> 1 parent comment
    FOREIGN KEY(parent_id)
    REFERENCES comments(id)
    ON DELETE CASCADE -- so that when the parent comment is deleted, its replies are also deleted
)AUTO_INCREMENT = 10001;

-- Our Likes Table
CREATE TABLE IF NOT EXISTS likes (
	id BIGINT AUTO_INCREMENT PRIMARY KEY,
    created_date DATETIME(6),
    vote_value INT NOT NULL DEFAULT 1, -- 1 = upvote/like, -1 = downvote/unlike
    user_id BIGINT NOT NULL,
    post_id BIGINT, -- this can be null as like can be on comment
    comment_id BIGINT, -- this can be null as like can be on post
    
    FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE CASCADE,
    
    FOREIGN KEY (post_id)
    REFERENCES posts(id)
    ON DELETE CASCADE,
    
    FOREIGN KEY (comment_id)
    REFERENCES comments(id)
    ON DELETE CASCADE,
    
    CONSTRAINT user_post_like 
    UNIQUE (user_id, post_id),
    
    CONSTRAINT user_comment_like 
    UNIQUE (user_id, comment_id)    
)AUTO_INCREMENT = 10001;

-- Our Saves Table
CREATE TABLE IF NOT EXISTS saves (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    created_date DATETIME(6),
    user_id BIGINT NOT NULL,
    post_id BIGINT,
    comment_id BIGINT,

    FOREIGN KEY (user_id)
    REFERENCES users(id),

    FOREIGN KEY (post_id)
    REFERENCES posts(id),

    FOREIGN KEY (comment_id)
    REFERENCES comments(id),

    CONSTRAINT user_saved_posts
    UNIQUE (user_id, post_id),

    CONSTRAINT user_saved_comments
    UNIQUE (user_id, comment_id)
) AUTO_INCREMENT = 10001;

-- Our Follows Table
CREATE TABLE IF NOT EXISTS follows (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    muted BIT(1) DEFAULT 0,
    follower_id BIGINT NOT NULL,
    following_id BIGINT NOT NULL,

    FOREIGN KEY (follower_id)
    REFERENCES users(id)
    ON DELETE CASCADE,

    FOREIGN KEY (following_id)
    REFERENCES users(id)
    ON DELETE CASCADE,

    CONSTRAINT user_following
    UNIQUE (follower_id, following_id)
) AUTO_INCREMENT = 10001;

-- Our Notifications Table
CREATE TABLE IF NOT EXISTS notifications(
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    type VARCHAR(30) NOT NULL,
    target_id BIGINT NOT NULL,
    `read` BIT(1) DEFAULT 0,
    created_date DATETIME(6),
    sender_id BIGINT NOT NULL,
    recipient_id BIGINT NOT NULL,

    FOREIGN KEY (sender_id)
    REFERENCES users(id),

    FOREIGN KEY (recipient_id)
    REFERENCES users(id)
) AUTO_INCREMENT = 10001;

-- Our History Table
CREATE TABLE IF NOT EXISTS history(
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    last_visited DATETIME(6),
    user_id BIGINT NOT NULL,
    post_id BIGINT NOT NULL,

    FOREIGN KEY (user_id)
    REFERENCES users(id),

    FOREIGN KEY (post_id)
    REFERENCES posts(id),

    CONSTRAINT user_visited_post
    UNIQUE (user_id, post_id)
) AUTO_INCREMENT = 10001;

-- Our Reports Table
CREATE TABLE IF NOT EXISTS reports (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    criteria VARCHAR(30) NOT NULL,
    description VARCHAR(500),
    resolved BIT(1) NOT NULL DEFAULT 0,
    created_date DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    reporter_id BIGINT NOT NULL,
    reported_user_id BIGINT,
    reported_post_id BIGINT,
    reported_comment_id BIGINT,

    FOREIGN KEY (reporter_id)
    REFERENCES users(id),

    FOREIGN KEY (reported_user_id)
    REFERENCES users(id),

    FOREIGN KEY (reported_post_id)
    REFERENCES posts(id),

    FOREIGN KEY (reported_comment_id)
    REFERENCES comments(id)
) AUTO_INCREMENT = 10001;

-- Our Moderation Logs Table
CREATE TABLE IF NOT EXISTS moderation_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    action_type VARCHAR(30) NOT NULL,
    criteria VARCHAR(30) NOT NULL,
    description VARCHAR(500),
    admin_id BIGINT NOT NULL,
    target_user_id BIGINT,
    target_post_id BIGINT,
    target_comment_id BIGINT,
    created_date DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    FOREIGN KEY (admin_id)
    REFERENCES users(id)
) AUTO_INCREMENT = 10001;

-- Our Appeals Table
CREATE TABLE IF NOT EXISTS appeals (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    target_type VARCHAR(20) NOT NULL,
    target_id BIGINT NOT NULL,
    reason VARCHAR(500) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    admin_response VARCHAR(500),
    reviewed_by_id BIGINT,
    created_date DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    reviewed_date DATETIME(6),

    FOREIGN KEY (user_id)
    REFERENCES users(id),

    FOREIGN KEY (reviewed_by_id)
    REFERENCES users(id)
) AUTO_INCREMENT = 10001;