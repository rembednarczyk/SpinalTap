#!/bin/bash
cd "$1" && timeout 900 pnpm build
