#!/bin/bash
cd "$(dirname "$0")"
: > cmds.txt
date +%s > boot_start.txt
tail -f cmds.txt | java @user_jvm_args.txt @libraries/net/minecraftforge/forge/1.20.1-47.4.32/win_args.txt nogui > console.log 2>&1
