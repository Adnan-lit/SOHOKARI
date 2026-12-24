package com.adnan.sohokari_backend.config;
import com.mongodb.MongoServerException;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.MongoDatabase;
import com.mongodb.client.model.IndexOptions;
import com.mongodb.client.model.Indexes;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.bson.Document;
import org.bson.conversions.Bson;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.mongodb.MongoDatabaseFactory;
import org.springframework.data.mongodb.config.EnableMongoAuditing;

@Slf4j
@Configuration
@EnableMongoAuditing
@RequiredArgsConstructor
public class MongoConfig {

    // The same factory the repositories use, so the indexes land in the database that holds the data.
    private final MongoDatabaseFactory mongoDatabaseFactory;

    @PostConstruct
    public void createIndexes() {
        MongoDatabase db = mongoDatabaseFactory.getMongoDatabase();
        log.info("Building indexes in database {}", db.getName());

        // ── providers collection ──────────────────────────────────────────
        MongoCollection<Document> providers = db.getCollection("providers");

        // 2dsphere index for location queries (nearby search)
        ensureIndex(providers,
                Indexes.geo2dsphere("location"),
                new IndexOptions().name("location_2dsphere")
        );

        // Text index for smart search (search by name, skills, bio, category)
        ensureIndex(providers,
                Indexes.compoundIndex(
                        new Document("serviceCategory", "text"),
                        new Document("skills",          "text"),
                        new Document("bio",             "text"),
                        new Document("serviceArea",     "text")
                ),
                new IndexOptions().name("provider_text_search")
        );

        // ── users collection ──────────────────────────────────────────────
        MongoCollection<Document> users = db.getCollection("users");
        ensureIndex(providers,
                Indexes.ascending("userId"),
                new IndexOptions().unique(true).name("userId_unique")
        );
        // ── bookings collection ───────────────────────────────────────────────
        MongoCollection<Document> bookings = db.getCollection("bookings");

        // Index for customer's booking history
        ensureIndex(bookings,
                Indexes.ascending("customerId"),
                new IndexOptions().name("booking_customerId")
        );

        // Index for provider's booking history
        ensureIndex(bookings,
                Indexes.ascending("providerId"),
                new IndexOptions().name("booking_providerId")
        );

        // Compound index to prevent double booking
        ensureIndex(bookings,
                Indexes.compoundIndex(
                        Indexes.ascending("providerId"),
                        Indexes.ascending("scheduledDate"),
                        Indexes.ascending("scheduledTime")
                ),
                new IndexOptions().name("booking_slot_index")
        );
        // ── reviews collection ────────────────────────────────────────────────
        MongoCollection<Document> reviews = db.getCollection("reviews");

        // Unique index: one review per booking
        ensureIndex(reviews,
                Indexes.ascending("bookingId"),
                new IndexOptions().unique(true).name("review_bookingId_unique")
        );

        // Index for fetching provider's reviews
        ensureIndex(reviews,
                Indexes.ascending("providerId"),
                new IndexOptions().name("review_providerId")
        );

        // ── payments collection ───────────────────────────────────────────────
        MongoCollection<Document> payments = db.getCollection("payments");

        ensureIndex(payments,
                Indexes.ascending("bookingId"),
                new IndexOptions().unique(true).name("payment_bookingId_unique")
        );
        ensureIndex(payments,
                Indexes.ascending("providerId"),
                new IndexOptions().name("payment_providerId")
        );
        ensureIndex(payments,
                Indexes.ascending("customerId"),
                new IndexOptions().name("payment_customerId")
        );

        // ── notifications collection ──────────────────────────────────────────
        MongoCollection<Document> notifications = db.getCollection("notifications");

        ensureIndex(notifications,
                Indexes.compoundIndex(
                        Indexes.ascending("userId"),
                        Indexes.descending("createdAt")
                ),
                new IndexOptions().name("notif_userId_createdAt")
        );
        ensureIndex(notifications,
                Indexes.compoundIndex(
                        Indexes.ascending("userId"),
                        Indexes.ascending("read")
                ),
                new IndexOptions().name("notif_userId_read")
        );

        // ── chat_messages collection ──────────────────────────────────────────
        MongoCollection<Document> chatMessages = db.getCollection("chat_messages");

        ensureIndex(chatMessages,
                Indexes.compoundIndex(
                        Indexes.ascending("chatId"),
                        Indexes.descending("timestamp")
                ),
                new IndexOptions().name("chat_chatId_timestamp")
        );
    }

    // The server refused this one index: log it and build the rest. A clash with an existing index arrives as a
    // MongoCommandException, duplicate values under a unique index as a DuplicateKeyException; both are
    // MongoServerExceptions. Client-side failures, like an unreachable database, are not, so they still stop startup.
    private void ensureIndex(MongoCollection<Document> collection, Bson keys, IndexOptions options) {
        try {
            collection.createIndex(keys, options);
        } catch (MongoServerException e) {
            log.warn("Index {} on {} was not built (code {}): {}",
                    options.getName(), collection.getNamespace().getCollectionName(), e.getCode(), e.getMessage());
        }
    }
}
