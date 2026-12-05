const { spawnSync, spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const cwd = path.resolve(__dirname, '../../backend');
const windows = process.platform === 'win32';
const args = ['clean', 'test-compile', 'dependency:build-classpath', '-Dmdep.outputFile=target/e2e-classpath.txt', '-q'];
const build = windows
  ? spawnSync('cmd.exe', ['/d', '/c', '.\\mvnw.cmd', ...args], { cwd, stdio: 'inherit' })
  : spawnSync('bash', ['mvnw', ...args], { cwd, stdio: 'inherit' });
if (build.status !== 0) process.exit(build.status || 1);
const cp = [path.join(cwd, 'target/test-classes'), path.join(cwd, 'target/classes'), fs.readFileSync(path.join(cwd, 'target/e2e-classpath.txt'), 'utf8').trim()].join(path.delimiter);
const child = spawn('java', ['-cp', cp, 'com.group6.loanmanagement.LoanManagementApplication', '--spring.profiles.active=test', '--server.address=127.0.0.1', '--server.port=18080', '--app.cors.allowed-origins=http://localhost:15174'], { cwd, stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { child.kill(); process.exit(); });
child.on('exit', code => process.exit(code || 0));
