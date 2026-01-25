package repository

import (
	"context"
	"errors"
	"fmt"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

var ErrNotFound = errors.New("record not found")

// Repository is a generic repository interface using Go generics
type Repository[T any] interface {
	Create(ctx context.Context, entity *T) error
	Update(ctx context.Context, entity *T) error
	Delete(ctx context.Context, id uuid.UUID) error
	GetByID(ctx context.Context, id uuid.UUID) (*T, error)
	GetAll(ctx context.Context, limit, offset int) ([]*T, error)
	FindBy(ctx context.Context, filters map[string]interface{}, limit, offset int) ([]*T, error)
	Count(ctx context.Context, filters map[string]interface{}) (int64, error)
}

// BaseRepository implements the Repository interface using GORM
type BaseRepository[T any] struct {
	db *gorm.DB
}

// NewRepository creates a new generic repository
func NewRepository[T any](db *gorm.DB) Repository[T] {
	return &BaseRepository[T]{db: db}
}

// Create creates a new record
func (r *BaseRepository[T]) Create(ctx context.Context, entity *T) error {
	result := r.db.WithContext(ctx).Create(entity)
	if result.Error != nil {
		return fmt.Errorf("failed to create entity: %w", result.Error)
	}
	return nil
}

// Update updates an existing record
func (r *BaseRepository[T]) Update(ctx context.Context, entity *T) error {
	result := r.db.WithContext(ctx).Save(entity)
	if result.Error != nil {
		return fmt.Errorf("failed to update entity: %w", result.Error)
	}
	return nil
}

// Delete deletes a record by ID
func (r *BaseRepository[T]) Delete(ctx context.Context, id uuid.UUID) error {
	result := r.db.WithContext(ctx).Delete(new(T), "id = ?", id)
	if result.Error != nil {
		return fmt.Errorf("failed to delete entity: %w", result.Error)
	}
	if result.RowsAffected == 0 {
		return ErrNotFound
	}
	return nil
}

// GetByID retrieves a record by ID
func (r *BaseRepository[T]) GetByID(ctx context.Context, id uuid.UUID) (*T, error) {
	var entity T
	result := r.db.WithContext(ctx).First(&entity, "id = ?", id)
	if result.Error != nil {
		if errors.Is(result.Error, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, fmt.Errorf("failed to get entity: %w", result.Error)
	}
	return &entity, nil
}

// GetAll retrieves all records with pagination
func (r *BaseRepository[T]) GetAll(ctx context.Context, limit, offset int) ([]*T, error) {
	var entities []*T
	result := r.db.WithContext(ctx).Limit(limit).Offset(offset).Find(&entities)
	if result.Error != nil {
		return nil, fmt.Errorf("failed to get entities: %w", result.Error)
	}
	return entities, nil
}

// FindBy finds records matching the given filters
func (r *BaseRepository[T]) FindBy(ctx context.Context, filters map[string]interface{}, limit, offset int) ([]*T, error) {
	var entities []*T
	query := r.db.WithContext(ctx)

	for key, value := range filters {
		query = query.Where(fmt.Sprintf("%s = ?", key), value)
	}

	result := query.Limit(limit).Offset(offset).Find(&entities)
	if result.Error != nil {
		return nil, fmt.Errorf("failed to find entities: %w", result.Error)
	}
	return entities, nil
}

// Count returns the count of records matching the filters
func (r *BaseRepository[T]) Count(ctx context.Context, filters map[string]interface{}) (int64, error) {
	var count int64
	query := r.db.WithContext(ctx)

	for key, value := range filters {
		query = query.Where(fmt.Sprintf("%s = ?", key), value)
	}

	result := query.Model(new(T)).Count(&count)
	if result.Error != nil {
		return 0, fmt.Errorf("failed to count entities: %w", result.Error)
	}
	return count, nil
}

// RepositoryFactory creates typed repositories for each domain entity
type RepositoryFactory struct {
	db *gorm.DB
}

// NewRepositoryFactory creates a new repository factory
func NewRepositoryFactory(db *gorm.DB) *RepositoryFactory {
	return &RepositoryFactory{db: db}
}

// GetUserRepository returns a repository for User entities
func (f *RepositoryFactory) GetUserRepository() Repository[any] {
	return NewRepository[any](f.db)
}

// GetStrategyRepository returns a repository for Strategy entities
func (f *RepositoryFactory) GetStrategyRepository() Repository[any] {
	return NewRepository[any](f.db)
}

// GetBotRepository returns a repository for Bot entities
func (f *RepositoryFactory) GetBotRepository() Repository[any] {
	return NewRepository[any](f.db)
}

// GetOrderRepository returns a repository for Order entities
func (f *RepositoryFactory) GetOrderRepository() Repository[any] {
	return NewRepository[any](f.db)
}
