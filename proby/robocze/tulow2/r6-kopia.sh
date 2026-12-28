cd /tmp/claude-0/s/999399459739/scratchpad/tulow2; W=/home/user/SpinalTap/.claude/worktrees/tulow
cp $W/packages/engine/src/renderer/{skirt-under,model-dress}.ts miara5/packages/engine/src/renderer/; cp $W/packages/engine/src/npr/moon-shadow.ts miara5/packages/engine/src/npr/
sed -i 's/if (!sub || sub.indexCount === count) return;/if ((globalThis as { miaraCalosc?: boolean }).miaraCalosc) count = mesh.getTotalIndices();\n  if (!sub || sub.indexCount === count) return;/' miara5/packages/engine/src/renderer/skirt-under.ts; grep -c miaraCalosc miara5/packages/engine/src/renderer/skirt-under.ts
