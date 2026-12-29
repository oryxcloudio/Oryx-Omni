//go:build !windows

package main

import "os/exec"

// hide is a no-op on Linux/Unix.
func hide(_ *exec.Cmd) {}
