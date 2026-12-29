//go:build windows

package main

import (
	"os/exec"
	"syscall"
)

// hide keeps a console window from opening on Windows.
func hide(cmd *exec.Cmd) {
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
}
