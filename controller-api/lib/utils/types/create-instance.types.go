package types

type CreateInstance struct {
	UUID     string `json:"uuid" binding:"required"`
	Name     string `json:"name"`
	VCPU     int    `json:"vCPU" binding:"required"`
	Memory   int    `json:"memory" binding:"required"`
	Storage  int    `json:"storage" binding:"required"`
	ServerID string    `json:"server" binding:"required"`
	OS       string `json:"os" binding:"required"`
	Auth     Auth   `json:"auth" binding:"required"`
}

type Auth struct {
	Password string   `json:"password"`
	SSH_KEY  []string `json:"ssh_key"`
}
