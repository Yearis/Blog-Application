package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Comment;
import com.yearis.blog_application.entity.Like;
import com.yearis.blog_application.entity.Post;
import com.yearis.blog_application.entity.Save;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.enums.NotificationType;
import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.exception.ResourceNotFoundException;
import com.yearis.blog_application.exception.UnAuthenticatedException;
import com.yearis.blog_application.mappers.CommentMapper;
import com.yearis.blog_application.payload.request.CommentRequest;
import com.yearis.blog_application.payload.response.CommentResponse;
import com.yearis.blog_application.repository.*;
import com.yearis.blog_application.service.CommentService;
import com.yearis.blog_application.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class CommentServiceImpl implements CommentService {

    private final CommentRepository commentRepository;
    private final PostRepository postRepository;
    private final UserRepository userRepository;
    private final LikeRepository likeRepository;
    private final CommentMapper commentMapper;
    private final NotificationService notificationService;
    private final SaveRepository saveRepository;

    // get our current user
    private User currentUser() {

        String usernameOrEmail = Objects.requireNonNull(SecurityContextHolder.getContext().getAuthentication()).getName();

        return userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }

    /// --- CRUD Operations ---

    /// C: Create/Save

    @Override
    @Transactional
    public CommentResponse createComment(Long postId, CommentRequest commentRequest) {

        User currentUser = currentUser();

        // 1st, we map our DTO to our entity
        Comment comment = commentMapper.mapToEntity(commentRequest);

        // our comment doesn't have a post, so we use post repository to get the post if it doesn't exist, we throw an error
        Post post = postRepository.findById(postId)
                        .orElseThrow(() -> new ResourceNotFoundException("Post", "post Id", postId));

        // now we link our comment to a post then to current user
        comment.setPost(post);
        comment.setAuthor(currentUser);

        // now we check if our comment has a parent or not
        // if it has a parent
        if (commentRequest.getParentId() != null) {

            // 1st, we check if that parent exists or not
            Comment parent = commentRepository.findById(commentRequest.getParentId())
                        .orElseThrow(() -> new ResourceNotFoundException("Comment", "comment Id", commentRequest.getParentId()));

            // does our parent comment belong to the same post
            if (!parent.getPost().getId().equals(postId)) {
                throw new BadRequestException("Comment doesn't belong to the post");
            }

            comment.setParent(parent);
        }

        // now we save our comment to DB
        Comment newComment = commentRepository.save(comment);

        Like firstLike = new Like();
        firstLike.setUser(currentUser);
        firstLike.setComment(newComment);
        // and we don't set the post as this like is only for comment

        likeRepository.save(firstLike);

        // sending notification
        if (newComment.getParent() == null) {
            if (!currentUser.getId().equals(post.getAuthor().getId())) {
                notificationService.createNotification(
                        currentUser.getId(),
                        post.getAuthor().getId(),
                        post.getId(),
                        NotificationType.COMMENT
                );
            }
        } else {
            Comment parent = newComment.getParent();
            if (!currentUser.getId().equals(parent.getAuthor().getId())) {
                notificationService.createNotification(
                        currentUser.getId(),
                        parent.getAuthor().getId(),
                        newComment.getId(),
                        NotificationType.REPLY
                );
            }
        }

        return commentMapper.mapToResponse(newComment);
    }

    /// R: Read/Find/Get

    @Override
    @Transactional(readOnly = true)
    public CommentResponse getCommentById(Long postId, Long commentId) {

        Post post = postRepository.findById(postId)
                            .orElseThrow(() -> new ResourceNotFoundException("Post", "post Id", postId));

        // if our comment doesn't exist we throw error
        Comment comment = commentRepository.findById(commentId)
                            .orElseThrow(() -> new ResourceNotFoundException("Comment", "comment Id", commentId));

        if (!comment.getPost().getId().equals(post.getId())) {
            throw new BadRequestException("Comment doesn't belong to the post");
        }

        return commentMapper.mapToResponse(comment);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CommentResponse> getCommentsByPostId(Long postId, int pageNo, int pageSize, String sortBy) {

        Sort sort;

        if ("bylikes".equalsIgnoreCase(sortBy)) {
            sort = Sort.by("likes").descending();
        } else if ("time".equalsIgnoreCase(sortBy)) {
            sort = Sort.by("createdDate").descending();
        } else {             
            // "default": combinations of likes and createdDate
            sort = Sort.by(Sort.Order.desc("likes"), Sort.Order.desc("createdDate"));
        }

        Pageable pageable = PageRequest.of(pageNo, pageSize, sort);

        Page<Comment> comments = commentRepository.findByPostIdAndParentIdIsNull(postId, pageable);

        return comments.stream()
                .map(commentMapper::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<CommentResponse> getRepliesByCommentId(Long postId, Long commentId, int pageNo, int pageSize) {

        // 1. Find the Parent Comment (The "Thread Starter")
        Comment parentComment = commentRepository.findById(commentId)
                                    .orElseThrow(() -> new ResourceNotFoundException("Comment", "id", commentId));

        // 2. SAFETY CHECK: Does this parent comment belong to the URL's post?
        if (!parentComment.getPost().getId().equals(postId)) {
                throw new BadRequestException("Comment does not belong to this post");
        }

        Sort sort = Sort.by("createdDate").ascending();

        Pageable pageable = PageRequest.of(pageNo, pageSize, sort);

        Page<Comment> comments = commentRepository.findByParentId(commentId, pageable);

        return comments.stream()
                .map(commentMapper::mapToResponse)
                .collect(Collectors.toList());
    }

    /// U: Update

    @Override
    @Transactional
    public CommentResponse updateComment(Long postId, Long commentId, CommentRequest commentRequest) {

        // we use post repository to get the post if it doesn't exist, we throw an error
        Post post = postRepository.findById(postId)
                        .orElseThrow(() -> new ResourceNotFoundException("Post", "post Id", postId));

        // we use comment repository to get the comment if it doesn't exist, we throw an error
        Comment comment = commentRepository.findById(commentId)
                            .orElseThrow(() -> new ResourceNotFoundException("Comment", "comment Id", commentId));

        // does our parent comment belong to the same post
        if (!comment.getPost().getId().equals(post.getId())) {
            throw new BadRequestException("Comment doesn't belong to the post");
        }

        // now we check that does user even has authority to update comment
        User currentUser = currentUser();

        User owner = comment.getAuthor();

        if (!currentUser.equals(owner)) {

            throw new UnAuthenticatedException("Unauthorized Access!");
        }

        // if everything is fine we allow the update
        comment.setBody(commentRequest.getBody());
        comment.setEdited(true);

        Comment updatedComment = commentRepository.save(comment);

        return commentMapper.mapToResponse(updatedComment);
    }

    /// D: Delete

    @Override
    @Transactional
    public void deleteComment(Long postId, Long commentId) {

        // we use post repository to get the post if it doesn't exist, we throw an error
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "post Id", postId));

        // we use comment repository to get the comment if it doesn't exist, we throw an error
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment", "comment Id", commentId));

        // does our parent comment belong to the same post
        if (!comment.getPost().getId().equals(postId)) {
            throw new BadRequestException("Comment doesn't belong to the post");
        }

        User currentUser = currentUser();
        User postOwner = post.getAuthor();
        User commentOwner = comment.getAuthor();

        boolean isCommentOwner = currentUser.equals(commentOwner);
        boolean isPostOwner = currentUser.equals(postOwner);
        boolean isAdmin = currentUser.getRoles().stream().anyMatch(role -> role.getName().equals("ROLE_ADMIN"));

        // as an admin should be allowed to delete inappropriate posts
        if (!isCommentOwner && !isPostOwner && !isAdmin) {

            throw new UnAuthenticatedException("Unauthorized Access!");
        }

        // now we need it so that when parent comment is deleted it doesn't collapse the replies

        // check if any replies in the list
        if (comment.getReplies() != null && !comment.getReplies().isEmpty()) {

            if ((isAdmin || isPostOwner) && !isCommentOwner) {
                comment.setBody("[removed by admin]"); // Admin or Post Owner removed it
            } else {
                comment.setBody("[deleted by user]"); // Author deleted it
            }

            comment.setAuthor(null);
            comment.setEdited(true);

            // now we save this rather than deleting in a way it's an update
            commentRepository.save(comment);
        } else {

            // if their no comments we can safely delete it
            commentRepository.delete(comment);
        }
    }

    /// --- Custom Methods ---

    // we need all the comments made by our user
    @Override
    @Transactional(readOnly = true)
    public List<CommentResponse> getCommentsByUserId(Long userId, int pageNo, int pageSize) {

        // we get the current user
        User currentUser = currentUser();

        // here we check if our current user's id is same as what's being passed in the methods
        // as comments are not public but private
        if (!currentUser.getId().equals(userId)) {

            throw new UnAuthenticatedException("Unauthorized access");
        }

        // sorting and breaking the comments into pages
        Sort sort = Sort.by("createdDate").descending();

        Pageable pageable = PageRequest.of(pageNo, pageSize, sort);

        // now we find the comments created by our currentUser
        Page<Comment> userComments = commentRepository.findByAuthorId(userId, pageable);

        return userComments.stream()
                .map(commentMapper::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<CommentResponse> findLikedCommentsByUserId(Long userId, int pageNo, int pageSize) {

        // get current user
        User currentUser = currentUser();

        // here we check if our current user's id is same as what's being passed in the methods
        if (!currentUser.getId().equals(userId)) {

            throw new UnAuthenticatedException("Unauthorized access");
        }

        // sorting and breaking the comments into pages
        Sort sort = Sort.by("createdDate").descending();

        Pageable pageable = PageRequest.of(pageNo, pageSize, sort);

        Page<Like> likedComments = likeRepository.findByUserIdAndCommentIsNotNull(userId, pageable);

        return likedComments.stream()
                .map(like -> commentMapper.mapToResponse(like.getComment()))
                .collect(Collectors.toList());
    }

    @Override
    public List<CommentResponse> findSavedCommentsByUserId(Long userId, int pageNo, int pageSize) {

        User currentUser = currentUser();

        if (!currentUser.getId().equals(userId)) {

            throw new UnAuthenticatedException("Unauthorized access");
        }

        Sort sort = Sort.by("createdDate").descending();

        Pageable pageable = PageRequest.of(pageNo, pageSize, sort);

        Page<Save> savedComments = saveRepository.findByUserIdAndCommentIsNotNull(userId, pageable);

        return savedComments.stream()
                .map(save -> commentMapper.mapToResponse(save.getComment()))
                .toList();
    }
}
