package com.leakycauldron.score;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "scores", indexes = @Index(name = "idx_scores_gold", columnList = "gold DESC"))
public class Score {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20)
    private String playerName;

    /** Total gold earned across the run. This is the ranking value. */
    @Column(nullable = false)
    private int gold;

    @Column(nullable = false)
    private int daysSurvived;

    @Column(nullable = false)
    private int customersServed;

    @Column(nullable = false)
    private int customersLost;

    @Column(nullable = false)
    private Instant createdAt;

    protected Score() {
    }

    public Score(String playerName, int gold, int daysSurvived, int customersServed, int customersLost) {
        this.playerName = playerName;
        this.gold = gold;
        this.daysSurvived = daysSurvived;
        this.customersServed = customersServed;
        this.customersLost = customersLost;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getPlayerName() { return playerName; }
    public int getGold() { return gold; }
    public int getDaysSurvived() { return daysSurvived; }
    public int getCustomersServed() { return customersServed; }
    public int getCustomersLost() { return customersLost; }
    public Instant getCreatedAt() { return createdAt; }
}
