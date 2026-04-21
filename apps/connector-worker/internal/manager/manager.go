package manager

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"sync"
	"time"

	"github.com/rs/zerolog/log"
	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"

	pb "isc.dev/proto/connector"
)

type PluginProcess struct {
	ConnectorID string
	BinaryName  string
	SocketPath  string
	Cmd         *exec.Cmd
	Client      pb.ConnectorPluginClient
	Conn        *grpc.ClientConn
}

type Manager struct {
	mu      sync.RWMutex
	plugins map[string]*PluginProcess // connectorID → process
	plugDir string
	sockDir string
}

func New(pluginDir, socketDir string) *Manager {
	return &Manager{
		plugins: make(map[string]*PluginProcess),
		plugDir: pluginDir,
		sockDir: socketDir,
	}
}

// Load starts a plugin binary and connects to it via gRPC.
func (m *Manager) Load(connectorID, binaryName string) (*PluginProcess, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	if p, ok := m.plugins[connectorID]; ok {
		return p, nil
	}

	binaryPath := filepath.Join(m.plugDir, binaryName)
	if _, err := os.Stat(binaryPath); err != nil {
		// try with .exe for windows
		if _, errExe := os.Stat(binaryPath + ".exe"); errExe == nil {
			binaryPath += ".exe"
		} else {
			return nil, fmt.Errorf("plugin binary not found: %s", binaryPath)
		}
	}

	socketPath := filepath.Join(m.sockDir, fmt.Sprintf("%s.sock", connectorID))
	_ = os.Remove(socketPath) // clean stale socket

	cmd := exec.Command(binaryPath)
	cmd.Env = append(os.Environ(), fmt.Sprintf("ISC_PLUGIN_SOCKET=%s", socketPath))
	cmd.Stdout = os.Stdout
	cmd.Stderr = os.Stderr

	if err := cmd.Start(); err != nil {
		return nil, fmt.Errorf("failed to start plugin: %w", err)
	}

	// Wait for socket to appear
	if err := waitForSocket(socketPath, 5*time.Second); err != nil {
		cmd.Process.Kill()
		return nil, fmt.Errorf("plugin socket timeout: %w", err)
	}

	conn, err := grpc.NewClient(
		"unix://"+socketPath,
		grpc.WithTransportCredentials(insecure.NewCredentials()),
	)
	if err != nil {
		cmd.Process.Kill()
		return nil, fmt.Errorf("grpc connect failed: %w", err)
	}

	proc := &PluginProcess{
		ConnectorID: connectorID,
		BinaryName:  binaryName,
		SocketPath:  socketPath,
		Cmd:         cmd,
		Client:      pb.NewConnectorPluginClient(conn),
		Conn:        conn,
	}

	m.plugins[connectorID] = proc
	log.Info().Str("connector", connectorID).Str("binary", binaryName).Msg("plugin loaded")
	return proc, nil
}

// Unload stops a plugin process and removes it.
func (m *Manager) Unload(connectorID string) {
	m.mu.Lock()
	defer m.mu.Unlock()

	p, ok := m.plugins[connectorID]
	if !ok {
		return
	}

	p.Conn.Close()
	p.Cmd.Process.Kill()
	os.Remove(p.SocketPath)
	delete(m.plugins, connectorID)
	log.Info().Str("connector", connectorID).Msg("plugin unloaded")
}

// Get returns a loaded plugin client.
func (m *Manager) Get(connectorID string) (pb.ConnectorPluginClient, bool) {
	m.mu.RLock()
	defer m.mu.RUnlock()
	p, ok := m.plugins[connectorID]
	if !ok {
		return nil, false
	}
	return p.Client, true
}

func waitForSocket(path string, timeout time.Duration) error {
	deadline := time.Now().Add(timeout)
	for time.Now().Before(deadline) {
		if _, err := os.Stat(path); err == nil {
			return nil
		}
		time.Sleep(50 * time.Millisecond)
	}
	return fmt.Errorf("socket %s did not appear within %s", path, timeout)
}
