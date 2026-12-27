package com.yearis.blog_application.service.impl;

import com.yearis.blog_application.entity.Post;
import com.yearis.blog_application.entity.User;
import com.yearis.blog_application.mappers.PostMapper;
import com.yearis.blog_application.payload.response.PostResponse;
import com.yearis.blog_application.repository.LikeRepository;
import com.yearis.blog_application.repository.PostRepository;
import com.yearis.blog_application.repository.SaveRepository;
import com.yearis.blog_application.repository.UserRepository;
import com.yearis.blog_application.service.HistoryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.client.RestClient;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("unchecked")
class RecommendationServiceImplTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private RestClient huggingFaceClient;
    @Mock
    private RestClient qdrantClient;
    @Mock
    private PostRepository postRepository;
    @Mock
    private LikeRepository likeRepository;
    @Mock
    private SaveRepository saveRepository;
    @Mock
    private PostMapper postMapper;
    @Mock
    private HistoryService historyService;
    @Mock
    private SecurityContext securityContext;
    @Mock
    private Authentication authentication;

    @Mock
    @SuppressWarnings("rawtypes")
    private RestClient.RequestHeadersUriSpec requestHeadersUriSpec;
    @Mock
    private RestClient.RequestBodyUriSpec requestBodyUriSpec;
    @Mock
    private RestClient.RequestBodySpec requestBodySpec;
    @Mock
    @SuppressWarnings("rawtypes")
    private RestClient.RequestHeadersSpec requestHeadersSpec;
    @Mock
    private RestClient.ResponseSpec responseSpec;

    private RecommendationServiceImpl recommendationService;

    @BeforeEach
    void setUp() {
        recommendationService = new RecommendationServiceImpl(userRepository, huggingFaceClient, qdrantClient, postRepository, likeRepository, saveRepository, postMapper, historyService);
        SecurityContextHolder.setContext(securityContext);
    }

    private void mockCurrentUser(User user) {
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.getName()).thenReturn(user.getUsername());
        when(userRepository.findByUsernameOrEmail(user.getUsername(), user.getUsername())).thenReturn(Optional.of(user));
    }

    @Test
    void testInitCollectionExistsSuccess() {
        when(qdrantClient.get()).thenReturn(requestHeadersUriSpec);
        when(requestHeadersUriSpec.uri(anyString())).thenReturn(requestHeadersSpec);
        when(requestHeadersSpec.retrieve()).thenReturn(responseSpec);

        assertDoesNotThrow(() -> recommendationService.init());
    }

    @Test
    void testInitCollectionDoesNotExistCreatesIt() {
        when(qdrantClient.get()).thenReturn(requestHeadersUriSpec);
        when(requestHeadersUriSpec.uri(anyString())).thenReturn(requestHeadersSpec);
        when(requestHeadersSpec.retrieve()).thenThrow(new RuntimeException("Collection not found"));

        when(qdrantClient.put()).thenReturn(requestBodyUriSpec);
        when(requestBodyUriSpec.uri(anyString())).thenReturn(requestBodySpec);
        when(requestBodySpec.body(any(Object.class))).thenReturn(requestBodySpec);
        when(requestBodySpec.retrieve()).thenReturn(responseSpec);

        assertDoesNotThrow(() -> recommendationService.init());

        verify(qdrantClient, times(1)).put();
    }

    @Test
    void testSavePostVector() {
        List<Double> vector = List.of(0.1, 0.2);
        when(huggingFaceClient.post()).thenReturn(requestBodyUriSpec);
        when(requestBodyUriSpec.body(any(Object.class))).thenReturn(requestBodyUriSpec);
        when(requestBodyUriSpec.retrieve()).thenReturn(responseSpec);
        when(responseSpec.body(any(ParameterizedTypeReference.class))).thenReturn(vector);

        when(qdrantClient.put()).thenReturn(requestBodyUriSpec);
        when(requestBodyUriSpec.uri(anyString())).thenReturn(requestBodySpec);
        when(requestBodySpec.body(any(Object.class))).thenReturn(requestBodySpec);
        when(requestBodySpec.retrieve()).thenReturn(responseSpec);

        assertDoesNotThrow(() -> recommendationService.savePostVector(10L, "Post Title Content"));

        verify(huggingFaceClient, times(1)).post();
        verify(qdrantClient, times(1)).put();
    }

    @Test
    void testDeletePostVector() {
        when(qdrantClient.post()).thenReturn(requestBodyUriSpec);
        when(requestBodyUriSpec.uri(anyString())).thenReturn(requestBodySpec);
        when(requestBodySpec.body(any(Object.class))).thenReturn(requestBodySpec);
        when(requestBodySpec.retrieve()).thenReturn(responseSpec);

        assertDoesNotThrow(() -> recommendationService.deletePostVector(10L));

        verify(qdrantClient, times(1)).post();
    }

    @Test
    void testGetRecommendationFeedFallbackSuccess() {
        User currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("reader");
        mockCurrentUser(currentUser);

        Page<Post> personalFeedPage = new PageImpl<>(Collections.emptyList());
        when(postRepository.getPersonalFeedByFollowers(eq(1L), any(Pageable.class))).thenReturn(personalFeedPage);

        List<PostResponse> feed = recommendationService.getRecommendationFeed(0, 10);

        assertNotNull(feed);
        assertTrue(feed.isEmpty());
        verify(postRepository, times(1)).getPersonalFeedByFollowers(eq(1L), any(Pageable.class));
    }
}
