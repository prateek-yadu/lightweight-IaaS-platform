package controller

import (
	"github.com/gin-gonic/gin"
	"github.com/prateek-yadu/lightweight-IaaS-platform/controller-api/lib/utils/response"
	"github.com/prateek-yadu/lightweight-IaaS-platform/controller-api/lib/utils/types"
	"github.com/prateek-yadu/lightweight-IaaS-platform/controller-api/services"
)

func CreateInstance(c *gin.Context) {
	var body types.CreateInstance

	if err := c.ShouldBindJSON(&body); err != nil {
		response.BadRequest(c, err)
		return
	}

	res, err := services.CreateInstance(body)

	if err != nil {
		response.InternalServerError(c, err)
		return
	}

	response.Created(c, res)
}
