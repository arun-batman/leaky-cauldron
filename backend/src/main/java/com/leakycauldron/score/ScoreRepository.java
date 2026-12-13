package com.leakycauldron.score;

import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ScoreRepository extends JpaRepository<Score, Long> {
    List<Score> findAllByOrderByGoldDescDaysSurvivedDescCreatedAtAsc(Pageable pageable);

    long countByGoldGreaterThan(int gold);
}
