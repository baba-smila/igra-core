#!/bin/bash
dir=$(dirname "$BASH_SOURCE")
cd $dir

# Style
source ../.sh/style.sh

# Paths
packages=../packages
package=$packages/core
dist=$package/dist
src=$dist/core/src
node_modules=$package/node_modules

# Pack main
../.sh/pack.sh core true

# Core and base merge
# Pack base
#../.sh/build.sh base
# Copy full base build to core
#echo -ne "  ${C2}Copying full base build to core..."
#cp -r ../base/dist/* $dist/base/src/ && \
#echo -e " OK"
# Merge node modules base to core
#../.sh/mergeModules.sh ../base $package && \

# Pack backend
../.sh/pack.sh backend true

# Move backend to core package root
echo -ne "[$name] ${C3}Copying backend...${X}"
mv $packages/backend $package/backend && \
echo -e " OK"

