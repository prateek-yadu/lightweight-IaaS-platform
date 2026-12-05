package services

import (
	"bytes"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/prateek-yadu/lightweight-IaaS-platform/controller-api/lib/utils/types"
)

func CreateInstance(instance types.CreateInstance) (gin.H, error) {

	// prepare body
	body, _ := json.Marshal(instance)

	// send req to orchestrator
	resp, err := http.Post("http://"+instance.ServerID+":8765/api/instance", "application/json", bytes.NewBuffer(body))

	if err != nil {
		log.Printf("Failed to create resource at: %s and the error is: %v\n", "postURL", err)
		return nil, errors.New("something went wrong")
	}

	defer resp.Body.Close()

	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		log.Fatalln(err)
	}

	var jsonBody any
	jerr := json.Unmarshal(respBody, &jsonBody)

	if jerr != nil {
		return nil, errors.New("somthing went wrong")
	}

	// return the response
	return gin.H{
		"response": jsonBody,
	}, nil
}
