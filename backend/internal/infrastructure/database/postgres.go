package database

import (
	"context"
	"fmt"
	"log"
	"os"
	"time"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// NewPostgres opens a GORM PostgreSQL connection pool with slow-query logging enabled.
func NewPostgres(dsn string, slowQueryThreshold time.Duration, customLogger logger.Interface, maxOpenConns ...int) (*gorm.DB, error) {
	gormLogger := customLogger
	if gormLogger == nil {
		gormLogger = logger.New(
			log.New(os.Stdout, "", log.LstdFlags),
			logger.Config{
				SlowThreshold:             slowQueryThreshold,
				LogLevel:                  logger.Warn,
				IgnoreRecordNotFoundError: true,
				Colorful:                  false,
			},
		)
	}

	db, err := gorm.Open(postgres.New(postgres.Config{
		DSN:                  dsn,
		PreferSimpleProtocol: true,
	}), &gorm.Config{
		Logger: gormLogger,
	})
	if err != nil {
		return nil, fmt.Errorf("open postgres connection: %w", err)
	}

	sqlDB, err := db.DB()
	if err != nil {
		return nil, fmt.Errorf("unwrap postgres sql.DB: %w", err)
	}
	openConns := 10
	if len(maxOpenConns) > 0 && maxOpenConns[0] > 0 {
		openConns = maxOpenConns[0]
	}
	idleConns := min(5, openConns)
	sqlDB.SetMaxIdleConns(idleConns)
	sqlDB.SetMaxOpenConns(openConns)
	sqlDB.SetConnMaxLifetime(30 * time.Minute)
	return db, nil
}

// Pinger adapts *gorm.DB to domain.HealthChecker.
type Pinger struct {
	db *gorm.DB
}

// NewPinger creates a PostgreSQL readiness checker.
func NewPinger(db *gorm.DB) *Pinger {
	return &Pinger{db: db}
}

// Check verifies database connectivity using the caller context.
func (p *Pinger) Check(ctx context.Context) error {
	if p == nil || p.db == nil {
		return fmt.Errorf("postgres client is nil")
	}
	sqlDB, err := p.db.DB()
	if err != nil {
		return fmt.Errorf("get sql.DB: %w", err)
	}
	if err := sqlDB.PingContext(ctx); err != nil {
		return fmt.Errorf("ping postgres: %w", err)
	}
	return nil
}
