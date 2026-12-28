// Package blogv1 stands in for the code protoc writes for the messages of
// docs/app/grpc.mdx, with only the parts its samples use.
package blogv1

import (
	"google.golang.org/protobuf/types/known/fieldmaskpb"
	"google.golang.org/protobuf/types/known/timestamppb"
)

// User is message User.
type User struct {
	Id        int64
	Name      string
	Email     string
	CreatedAt *timestamppb.Timestamp
}

// GetId returns the id, or 0 on a nil message.
func (u *User) GetId() int64 {
	if u == nil {
		return 0
	}

	return u.Id
}

// GetName returns the name, or "" on a nil message.
func (u *User) GetName() string {
	if u == nil {
		return ""
	}

	return u.Name
}

// GetEmail returns the email, or "" on a nil message.
func (u *User) GetEmail() string {
	if u == nil {
		return ""
	}

	return u.Email
}

// Post is message Post.
type Post struct {
	Id        int64
	Title     string
	CreatedAt *timestamppb.Timestamp
}

// UpdateUserRequest is message UpdateUserRequest.
type UpdateUserRequest struct {
	User       *User
	UpdateMask *fieldmaskpb.FieldMask
}

// GetUser returns the user.
func (r *UpdateUserRequest) GetUser() *User { return r.User }

// GetUpdateMask returns the mask.
func (r *UpdateUserRequest) GetUpdateMask() *fieldmaskpb.FieldMask { return r.UpdateMask }

// ListPostsRequest is message ListPostsRequest.
type ListPostsRequest struct {
	UserId    int64
	PageSize  int32
	PageToken string
}

// GetUserId returns the user's id.
func (r *ListPostsRequest) GetUserId() int64 { return r.UserId }

// GetPageSize returns the page size.
func (r *ListPostsRequest) GetPageSize() int32 { return r.PageSize }

// GetPageToken returns the page token.
func (r *ListPostsRequest) GetPageToken() string { return r.PageToken }

// ListPostsResponse is message ListPostsResponse.
type ListPostsResponse struct {
	Posts         []*Post
	NextPageToken string
}

// ExportPostsRequest is message ExportPostsRequest.
type ExportPostsRequest struct {
	UserId int64
}

// GetUserId returns the user's id.
func (r *ExportPostsRequest) GetUserId() int64 { return r.UserId }
