package com.adnan.sohokari_backend.config;

import com.mongodb.DuplicateKeyException;
import com.mongodb.MongoCommandException;
import com.mongodb.MongoNamespace;
import com.mongodb.MongoTimeoutException;
import com.mongodb.ServerAddress;
import com.mongodb.WriteConcernResult;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.MongoDatabase;
import com.mongodb.client.model.IndexOptions;
import org.bson.BsonDocument;
import org.bson.BsonInt32;
import org.bson.BsonString;
import org.bson.Document;
import org.bson.conversions.Bson;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.mongodb.MongoDatabaseFactory;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MongoConfigTest {

    @Mock MongoDatabaseFactory factory;
    @Mock MongoDatabase db;

    private final Map<String, MongoCollection<Document>> collections = new HashMap<>();

    @BeforeEach
    void setUp() {
        when(factory.getMongoDatabase()).thenReturn(db);
        lenient().when(db.getName()).thenReturn("test");
        when(db.getCollection(anyString())).thenAnswer(call -> collection(call.getArgument(0)));
    }

    @SuppressWarnings("unchecked")
    private MongoCollection<Document> collection(String name) {
        return collections.computeIfAbsent(name, n -> {
            MongoCollection<Document> c = mock(MongoCollection.class);
            lenient().when(c.getNamespace()).thenReturn(new MongoNamespace("test", n));
            return c;
        });
    }

    private static MongoCommandException serverError(int code, String message) {
        return new MongoCommandException(
                new BsonDocument("code", new BsonInt32(code)).append("errmsg", new BsonString(message)),
                new ServerAddress());
    }

    // What the driver really throws when a unique index meets duplicate values: CreateIndexesOperation turns the
    // server's code 11000 into a DuplicateKeyException, which is a MongoServerException but not a MongoCommandException.
    private static DuplicateKeyException duplicateKey(String message) {
        return new DuplicateKeyException(
                new BsonDocument("code", new BsonInt32(11000)).append("errmsg", new BsonString(message)),
                new ServerAddress(), WriteConcernResult.acknowledged(0, false, null));
    }

    @Test
    void indexesGoToTheDatabaseTheAppUses() {
        new MongoConfig(factory).createIndexes();

        verify(db, atLeastOnce()).getCollection("providers");
        for (String name : List.of("providers", "bookings", "reviews", "payments", "notifications", "chat_messages")) {
            verify(collection(name), atLeastOnce()).createIndex(any(Bson.class), any(IndexOptions.class));
        }
    }

    @Test
    void aConflictingIndexIsSkippedAndTheRestAreBuilt() {
        when(collection("providers").createIndex(any(Bson.class), any(IndexOptions.class)))
                .thenThrow(serverError(85, "Index already exists with a different name"))
                .thenReturn("ok");

        assertThatCode(() -> new MongoConfig(factory).createIndexes()).doesNotThrowAnyException();

        verify(collection("providers"), times(3)).createIndex(any(Bson.class), any(IndexOptions.class));
        verify(collection("bookings"), times(3)).createIndex(any(Bson.class), any(IndexOptions.class));
    }

    @Test
    void aDuplicateKeyOnAUniqueIndexIsSkipped() {
        when(collection("payments").createIndex(any(Bson.class), any(IndexOptions.class)))
                .thenThrow(duplicateKey("E11000 duplicate key error collection: test.payments index: payment_bookingId_unique"))
                .thenReturn("ok");

        assertThatCode(() -> new MongoConfig(factory).createIndexes()).doesNotThrowAnyException();

        verify(collection("notifications"), times(2)).createIndex(any(Bson.class), any(IndexOptions.class));
    }

    @Test
    void anUnreachableDatabaseStillStopsStartup() {
        when(collection("providers").createIndex(any(Bson.class), any(IndexOptions.class)))
                .thenThrow(new MongoTimeoutException("Timed out while waiting for a server"));

        assertThatThrownBy(() -> new MongoConfig(factory).createIndexes())
                .isInstanceOf(MongoTimeoutException.class);
    }
}
