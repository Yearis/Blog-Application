package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Comment;
import com.yearis.blog_application.entity.Like;
import com.yearis.blog_application.entity.Post;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.enums.NotificationType;
import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.payload.response.LikeResponse;
import com.yearis.blog_application.repository.CommentRepository;
import com.yearis.blog_application.repository.LikeRepository;
import com.yearis.blog_application.repository.PostRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LikeServiceImplTest {

    @Mock
    private LikeRepository likeRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private PostRepository postRepository;
    @Mock
    private CommentRepository commentRepository;
    @Mock
    private NotificationService notificationService;
    @Mock
    private SecurityContext securityContext;
    @Mock
    private Authentication authentication;

    private LikeServiceImpl likeService;

    @BeforeEach
    void setUp() {
        likeService = new LikeServiceImpl(likeRepository, userRepository, postRepository, commentRepository, notificationService);
        SecurityContextHolder.setContext(securityContext);
    }

    private void mockCurrentUser(User user) {
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.getName()).thenReturn(user.getUsername());
        when(userRepository.findByUsernameOrEmail(user.getUsername(), user.getUsername())).thenReturn(Optional.of(user));
    }

    @Test
    void testToggleLikePostNewLikeSuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("liker");
        mockCurrentUser(currentUser);

        User author = new User();
        author.setId(2L);

        Post post = new Post();
        post.setId(10L);
        post.setAuthor(author);
        post.setLikes(0);
        post.setDeleted(false);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(likeRepository.findByUserAndPost(currentUser, post)).thenReturn(Optional.empty());

        LikeResponse response = likeService.toggleLikePost(10L);

        assertEquals(1, post.getLikes());
        assertEquals(1, response.getUserVote());
        assertTrue(response.isLiked());
        assertEquals(1, response.getLikes());
        verify(likeRepository, times(1)).save(any(Like.class));
        verify(postRepository, times(1)).save(post);
    }

    @Test
    void testToggleLikePostUndoUpvoteSuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("liker");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);
        post.setLikes(1);
        post.setDeleted(false);

        Like existingLike = new Like();
        existingLike.setUser(currentUser);
        existingLike.setPost(post);
        existingLike.setVoteValue(1);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(likeRepository.findByUserAndPost(currentUser, post)).thenReturn(Optional.of(existingLike));

        LikeResponse response = likeService.toggleLikePost(10L);

        assertEquals(0, post.getLikes());
        assertEquals(0, response.getUserVote());
        assertFalse(response.isLiked());
        assertEquals(0, response.getLikes());
        verify(likeRepository, times(1)).delete(existingLike);
        verify(postRepository, times(1)).save(post);
    }

    @Test
    void testToggleUnlikePostNewDownvoteSuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("liker");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);
        post.setLikes(1);
        post.setDeleted(false);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(likeRepository.findByUserAndPost(currentUser, post)).thenReturn(Optional.empty());

        LikeResponse response = likeService.toggleUnlikePost(10L);

        assertEquals(0, post.getLikes());
        assertEquals(-1, response.getUserVote());
        assertFalse(response.isLiked());
        assertEquals(0, response.getLikes());
        verify(likeRepository, times(1)).save(any(Like.class));
        verify(postRepository, times(1)).save(post);
    }

    @Test
    void testToggleUnlikePostUndoDownvoteSuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("liker");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);
        post.setLikes(-1);
        post.setDeleted(false);

        Like existingLike = new Like();
        existingLike.setUser(currentUser);
        existingLike.setPost(post);
        existingLike.setVoteValue(-1);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(likeRepository.findByUserAndPost(currentUser, post)).thenReturn(Optional.of(existingLike));

        LikeResponse response = likeService.toggleUnlikePost(10L);

        assertEquals(0, post.getLikes());
        assertEquals(0, response.getUserVote());
        assertFalse(response.isLiked());
        assertEquals(0, response.getLikes());
        verify(likeRepository, times(1)).delete(existingLike);
    }

    @Test
    void testSwitchUpvoteToDownvoteShiftsByMinusTwo() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("liker");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);
        post.setLikes(2);
        post.setDeleted(false);

        Like existingLike = new Like();
        existingLike.setUser(currentUser);
        existingLike.setPost(post);
        existingLike.setVoteValue(1);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(likeRepository.findByUserAndPost(currentUser, post)).thenReturn(Optional.of(existingLike));

        LikeResponse response = likeService.toggleUnlikePost(10L);

        assertEquals(0, post.getLikes());
        assertEquals(-1, existingLike.getVoteValue());
        assertEquals(-1, response.getUserVote());
        assertFalse(response.isLiked());
        assertEquals(0, response.getLikes());
        verify(likeRepository, times(1)).save(existingLike);
    }

    @Test
    void testSwitchDownvoteToUpvoteShiftsByPlusTwo() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("liker");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);
        post.setLikes(0);
        post.setDeleted(false);

        Like existingLike = new Like();
        existingLike.setUser(currentUser);
        existingLike.setPost(post);
        existingLike.setVoteValue(-1);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(likeRepository.findByUserAndPost(currentUser, post)).thenReturn(Optional.of(existingLike));

        LikeResponse response = likeService.toggleLikePost(10L);

        assertEquals(2, post.getLikes());
        assertEquals(1, existingLike.getVoteValue());
        assertEquals(1, response.getUserVote());
        assertTrue(response.isLiked());
        assertEquals(2, response.getLikes());
        verify(likeRepository, times(1)).save(existingLike);
    }

    @Test
    void testLegacyZeroVoteValueFallbackAddsOneNotTwo() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("liker");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);
        post.setLikes(1);
        post.setDeleted(false);

        Like legacyLike = new Like();
        legacyLike.setUser(currentUser);
        legacyLike.setPost(post);
        legacyLike.setVoteValue(0);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(likeRepository.findByUserAndPost(currentUser, post)).thenReturn(Optional.of(legacyLike));

        LikeResponse response = likeService.toggleLikePost(10L);

        assertEquals(2, post.getLikes());
        assertEquals(1, legacyLike.getVoteValue());
        assertEquals(1, response.getUserVote());
        assertEquals(2, response.getLikes());
    }

    @Test
    void testToggleLikePostMilestoneReachedTriggersNotification() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("liker");
        mockCurrentUser(currentUser);

        User author = new User();
        author.setId(2L);

        Post post = new Post();
        post.setId(10L);
        post.setAuthor(author);
        post.setLikes(4);
        post.setLastNotifiedLikeMilestone(0);
        post.setDeleted(false);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(likeRepository.findByUserAndPost(currentUser, post)).thenReturn(Optional.empty());

        likeService.toggleLikePost(10L);

        assertEquals(5, post.getLikes());
        assertEquals(5, post.getLastNotifiedLikeMilestone());
        verify(notificationService, times(1)).createNotification(1L, 2L, 10L, NotificationType.LIKE_POST);
    }

    @Test
    void testToggleLikeDeletedPostThrowsException() {
        User currentUser = new User();
        currentUser.setUsername("liker");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);
        post.setDeleted(true);

        when(postRepository.findById(10L)).thenReturn(Optional.of(post));

        assertThrows(BadRequestException.class, () -> likeService.toggleLikePost(10L));
    }

    @Test
    void testToggleLikeCommentNewLikeSuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("liker");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);

        Comment comment = new Comment();
        comment.setId(20L);
        comment.setPost(post);
        comment.setLikes(0);
        comment.setDeleted(false);

        when(commentRepository.findById(20L)).thenReturn(Optional.of(comment));
        when(likeRepository.findByUserAndComment(currentUser, comment)).thenReturn(Optional.empty());

        LikeResponse response = likeService.toggleLikeComment(10L, 20L);

        assertEquals(1, comment.getLikes());
        assertEquals(1, response.getUserVote());
        assertTrue(response.isLiked());
        verify(likeRepository, times(1)).save(any(Like.class));
        verify(commentRepository, times(1)).save(comment);
    }

    @Test
    void testToggleUnlikeCommentSwitchShiftsByMinusTwo() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("liker");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);

        Comment comment = new Comment();
        comment.setId(20L);
        comment.setPost(post);
        comment.setLikes(2);
        comment.setDeleted(false);

        Like existingLike = new Like();
        existingLike.setUser(currentUser);
        existingLike.setComment(comment);
        existingLike.setVoteValue(1);

        when(commentRepository.findById(20L)).thenReturn(Optional.of(comment));
        when(likeRepository.findByUserAndComment(currentUser, comment)).thenReturn(Optional.of(existingLike));

        LikeResponse response = likeService.toggleUnlikeComment(10L, 20L);

        assertEquals(0, comment.getLikes());
        assertEquals(-1, response.getUserVote());
        assertFalse(response.isLiked());
        assertEquals(0, response.getLikes());
    }

    @Test
    void testToggleLikeCommentPostMismatchThrowsException() {
        User currentUser = new User();
        currentUser.setUsername("liker");
        mockCurrentUser(currentUser);

        Post otherPost = new Post();
        otherPost.setId(99L);

        Comment comment = new Comment();
        comment.setId(20L);
        comment.setPost(otherPost);
        comment.setDeleted(false);

        when(commentRepository.findById(20L)).thenReturn(Optional.of(comment));

        assertThrows(BadRequestException.class, () -> likeService.toggleLikeComment(10L, 20L));
    }

    @Test
    void testToggleLikeDeletedCommentThrowsException() {
        User currentUser = new User();
        currentUser.setUsername("liker");
        mockCurrentUser(currentUser);

        Comment comment = new Comment();
        comment.setId(20L);
        comment.setDeleted(true);

        when(commentRepository.findById(20L)).thenReturn(Optional.of(comment));

        assertThrows(BadRequestException.class, () -> likeService.toggleLikeComment(10L, 20L));
    }
}
