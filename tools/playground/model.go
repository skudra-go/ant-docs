package main

import "github.com/skudra-go/ant"

// The models of every example. The page shows them behind "The models".

type User struct {
	ant.Base
	Name  string
	Email string `ant:"unique"`
	Age   int
	Bio   *string
	Posts []Post
}

type Post struct {
	ant.Base
	UserID    int64
	Title     string
	Published bool
	Views     int
	Meta      ant.JSON[Meta]
	User      *User
	Tags      []Tag
}

func (Post) Configure(b *ant.ModelBuilder[Post]) {
	b.ManyToMany(&Posts.Tags).Through("post_tags")
}

type Tag struct {
	ID   int64
	Name string `ant:"unique"`
}

type Meta struct {
	Language string   `json:"language"`
	Minutes  int      `json:"minutes"`
	Topics   []string `json:"topics"`
}

type DB struct {
	ant.Context
	Users ant.Table[User]
	Posts ant.Table[Post]
	Tags  ant.Table[Tag]
}

var (
	Users = ant.Fields[User]()
	Posts = ant.Fields[Post]()
	Tags  = ant.Fields[Tag]()
)
