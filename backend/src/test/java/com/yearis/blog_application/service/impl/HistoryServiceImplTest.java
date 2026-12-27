package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.History;
import com.yearis.blog_application.entity.Post;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.exception.ResourceNotFoundException;
import com.yearis.blog_application.mappers.PostMapper;
import com.yearis.blog_application.payload.response.PostResponse;
import com.yearis.blog_application.repository.HistoryRepository;
import com.yearis.blog_application.repository.LikeRepository;
import com.yearis.blog_application.repository.PostRepository;
import com.yearis.blog_application.repository.SaveRepository;
import com.yearis.blog_application.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class HistoryServiceImplTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PostRepository postRepository;
    @Mock
    private HistoryRepository historyRepository;
    @Mock
    private LikeRepository likeRepository;
    @Mock
    private SaveRepository saveRepository;
    @Mock
    private PostMapper postMapper;
    @Mock
    private SecurityContext securityContext;
    @Mock
    private Authentication authentication;

    private HistoryServiceImpl historyService;

    @BeforeEach
    void setUp() {
        historyService = new HistoryServiceImpl(userRepository, postRepository, historyRepository, likeRepository, saveRepository, postMapper);
        SecurityContextHolder.setContext(securityContext);
    }

    private void mockCurrentUser(User user) {
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.getName()).thenReturn(user.getUsername());
        when(userRepository.findByUsernameOrEmail(user.getUsername(), user.getUsername())).thenReturn(Optional.of(user));
    }

    @Test
    void testCreateHistoryNewRecordSuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("reader");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);

        when(authentication.isAuthenticated()).thenReturn(true);
        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(historyRepository.findByUserIdAndPostId(1L, 10L)).thenReturn(Optional.empty());

        historyService.createHistory(10L);

        verify(historyRepository, times(1)).save(any(History.class));
    }

    @Test
    void testCreateHistoryExistingRecordUpdatesTimeSuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("reader");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);

        History existingHistory = new History();
        existingHistory.setUser(currentUser);
        existingHistory.setPost(post);

        when(authentication.isAuthenticated()).thenReturn(true);
        when(postRepository.findById(10L)).thenReturn(Optional.of(post));
        when(historyRepository.findByUserIdAndPostId(1L, 10L)).thenReturn(Optional.of(existingHistory));

        historyService.createHistory(10L);

        assertNotNull(existingHistory.getLastVisited());
        verify(historyRepository, times(1)).save(existingHistory);
    }

    @Test
    void testCreateHistoryUnauthenticatedReturnsImmediately() {
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(false);

        historyService.createHistory(10L);

        verifyNoInteractions(postRepository);
        verifyNoInteractions(historyRepository);
    }

    @Test
    void testCreateHistoryPostNotFoundThrowsException() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("reader");
        mockCurrentUser(currentUser);

        when(authentication.isAuthenticated()).thenReturn(true);
        when(postRepository.findById(10L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> historyService.createHistory(10L));
    }

    @Test
    void testGetUserHistorySuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("reader");
        mockCurrentUser(currentUser);

        Post post = new Post();
        post.setId(10L);
        List<Post> postsList = List.of(post);
        Page<Post> postsPage = new PageImpl<>(postsList);

        when(historyRepository.getHistoryByUser_Id(eq(1L), any(Pageable.class))).thenReturn(postsPage);
        when(postMapper.mapToResponse(post)).thenReturn(new PostResponse());

        List<PostResponse> result = historyService.getUserHistory();

        assertNotNull(result);
        assertEquals(1, result.size());
        verify(postMapper, times(1)).mapToResponse(post);
    }

    @Test
    void testGetRecentlyViewedPostIdsSuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("reader");
        mockCurrentUser(currentUser);

        List<Long> postIds = List.of(10L, 20L);
        when(historyRepository.getPostIdsOfLastViewed(eq(1L), any(Pageable.class))).thenReturn(postIds);

        List<Long> result = historyService.getRecentlyViewedPostIds();

        assertNotNull(result);
        assertEquals(2, result.size());
        assertEquals(10L, result.get(0));
    }
}
