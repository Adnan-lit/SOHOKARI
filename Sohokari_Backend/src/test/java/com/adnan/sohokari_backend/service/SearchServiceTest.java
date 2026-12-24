package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.dto.request.SearchRequest;
import com.adnan.sohokari_backend.model.Provider;
import com.adnan.sohokari_backend.model.VerificationStatus;
import com.adnan.sohokari_backend.repository.UserRepository;
import org.bson.Document;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class SearchServiceTest {

    @Mock MongoTemplate mongoTemplate;
    @Mock UserRepository users;
    @Mock ProviderService providerService;
    @InjectMocks SearchService service;

    @Test
    void servicesSearchLeavesOutRejectedProviders() {
        SearchRequest req = new SearchRequest();
        req.setQ("wiring");

        service.search(req);

        ArgumentCaptor<Query> query = ArgumentCaptor.forClass(Query.class);
        verify(mongoTemplate).find(query.capture(), eq(Provider.class));
        List<Document> all = query.getValue().getQueryObject().getList("$and", Document.class);
        assertThat(all).anySatisfy(filter -> assertThat(filter.get("verificationStatus", Document.class).get("$ne"))
                .isEqualTo(VerificationStatus.REJECTED));
    }
}
