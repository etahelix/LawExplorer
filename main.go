// Copyright (c) 2026 Eta Helix. All Rights Reserved.
// PROPRIETARY & CONFIDENTIAL — DO NOT COPY, REDISTRIBUTE, OR MODIFY WITHOUT WRITTEN PERMISSION.

package main

import (
	"fmt"
	"net/http"
	"runtime"
)

func main() {
	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprintf(w, "LawExplorer Go service is running (%s/%s) | © 2026 Eta Helix — DO NOT COPY\n", runtime.GOOS, runtime.GOARCH)
	})
	fmt.Printf("LawExplorer Go service listening on :8080 (%s/%s)\n", runtime.GOOS, runtime.GOARCH)
	fmt.Println("Notice: © 2026 Eta Helix. All Rights Reserved. DO NOT COPY.")
	if err := http.ListenAndServe(":8080", nil); err != nil {
		panic(err)
	}
}
