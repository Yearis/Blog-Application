package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Comment;
import com.yearis.blog_application.entity.Like;
import com.yearis.blog_application.entity.Post;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.entity.Save;
import com.yearis.blog_application.enums.NotificationType;
import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.exception.ResourceNotFoundException;
import com.yearis.blog_application.exception.UnauthorizedAccessException;
import com.yearis.blog_application.mappers.CommentMapper;
import com.yearis.blog_application.payload.request.CommentRequest;
import com.yearis.blog_application.payload.response.CommentResponse;
import com.yearis.blog_application.repository.CommentRepository;
import com.yearis.blog_application.repository.LikeRepository;
import com.yearis.blog_application.repository.PostRepository;
import com.yearis.blog_application.repository.SaveRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.CommentService;
import com.yearis.blog_application.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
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

    private Optional<User> getAuthenticatedUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            return Optional.empty();
        }
        String usernameOrEmail = authentication.getName();
        return userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail);
    }

    private CommentResponse toCommentResponse(Comment comment, User viewer) {
        CommentResponse response = commentMapper.mapToResponse(comment);
        if (comment.isDeleted() && comment.getAuthor() != null && viewer != null) {
            boolean isOwner = viewer.getId().equals(comment.getAuthor().getId());
            boolean isAdmin = viewer.getRoles().stream()
                    .anyMatch(r -> r.getName().equals("ROLE_ADMIN") || r.getName().equals("ROLE_SUPER_ADMIN"));
            if (isOwner || isAdmin) {
                response.setBody(comment.getBody());
            }
        }
        if (viewer != null) {
            int userVote = likeRepository.findByUserAndComment(viewer, comment)
                    .map(Like::getVoteValue)
                    .orElse(0);
            response.setUserVote(userVote);
            response.setLiked(userVote == 1);
            response.setSaved(saveRepository.findByUserAndComment(viewer, comment).isPresent());
        }
        return response;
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
        

        return toCommentResponse(newComment, currentUser);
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

        User viewer = getAuthenticatedUser().orElse(null);
        return toCommentResponse(comment, viewer);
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

        User viewer = getAuthenticatedUser().orElse(null);
        return comments.stream()
                .map(comment -> toCommentResponse(comment, viewer))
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

        User viewer = getAuthenticatedUser().orElse(null);
        return comments.stream()
                .map(comment -> toCommentResponse(comment, viewer))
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

            throw new UnauthorizedAccessException("Unauthorized Access!");
        }

        // if everything is fine we allow the update
        comment.setBody(commentRequest.getBody());
        comment.setEdited(true);

        Comment updatedComment = commentRepository.save(comment);

        return toCommentResponse(updatedComment, currentUser);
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

        if (!isCommentOwner && !isPostOwner && !isAdmin) {

            throw new UnauthorizedAccessException("Unauthorized Access!");
        }

        // as an admin should be allowed to delete inappropriate comments
        if (isAdmin && !isCommentOwner) {

            // send a notification to the comment author
            if (commentOwner != null) {
                notificationService.createNotification(currentUser.getId(), commentOwner.getId(), commentId, NotificationType.DELETED);
            }
        } else {
            comment.setBody("[deleted by user]");
            comment.setAuthor(null);
        }

        comment.setDeleted(true);
        commentRepository.save(comment);
    }

    @Override
    @Transactional
    public void restoreComment(Long id) {


        commentRepository.restoreCommentById(id);
    }

    /// --- Custom Methods ---

    // we need all the comments made by our user
    @Override
    @Transactional(readOnly = true)
    public List<CommentResponse> getCommentsByUserId(Long userId, int pageNo, int pageSize) {

        /// OLD LOGIC
        /*
            // we get the current user
            User currentUser = currentUser();
            
            // here we check if our current user's id is same as what's being passed in the methods
            // as comments are not public but private
            if (!currentUser.getId().equals(userId)) {
                
            throw new UnauthorizedAccessException("Unauthorized access");
            }
        */
       
        /// NEW LOGIC
        // get the user who's comments we wanna see
        User targetUser = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        // this is so that if the one requesting is an admin they should be allowed to see
        User viewer = getAuthenticatedUser().orElse(null);

        if (!targetUser.isCommentsVisible()) {
            boolean isOwner = viewer != null && viewer.getId().equals(targetUser.getId());

            boolean isAdmin = viewer != null && viewer.getRoles().stream()
                .anyMatch(r -> r.getName().equals("ROLE_ADMIN") || r.getName().equals("ROLE_SUPER_ADMIN"));

            // if neither owner nor admin then u have no permission to see
            if (!isOwner && !isAdmin) {
                return List.of();
            }
        }

        // SAME AS BEFOR

        // sorting and breaking the comments into pages
        Sort sort = Sort.by("createdDate").descending();

        Pageable pageable = PageRequest.of(pageNo, pageSize, sort);

        // now we find the comments created by our currentUser
        Page<Comment> userComments = commentRepository.findByAuthorId(userId, pageable);

        return userComments.stream()
                .map(comment -> toCommentResponse(comment, viewer))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<CommentResponse> findLikedCommentsByUserId(Long userId, int pageNo, int pageSize) {

        // get current user
        User currentUser = currentUser();

        // here we check if our current user's id is same as what's being passed in the methods
        if (!currentUser.getId().equals(userId)) {

            throw new UnauthorizedAccessException("Unauthorized access");
        }

        // sorting and breaking the comments into pages
        Sort sort = Sort.by("createdDate").descending();

        Pageable pageable = PageRequest.of(pageNo, pageSize, sort);

        Page<Like> likedComments = likeRepository.findByUserIdAndCommentIsNotNull(userId, pageable);

        return likedComments.stream()
                .map(like -> toCommentResponse(like.getComment(), currentUser))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<CommentResponse> findSavedCommentsByUserId(Long userId, int pageNo, int pageSize) {
        User currentUser = currentUser();

        if (!currentUser.getId().equals(userId)) {
            throw new UnauthorizedAccessException("Unauthorized access");
        }

        Sort sort = Sort.by("createdAt").descending();
        Pageable pageable = PageRequest.of(pageNo, pageSize, sort);

        Page<Save> savedComments = saveRepository.findByUserIdAndCommentIsNotNull(userId, pageable);

        return savedComments.stream()
                .map(save -> toCommentResponse(save.getComment(), currentUser))
                .toList();
    }
}
