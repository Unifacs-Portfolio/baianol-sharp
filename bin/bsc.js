#!/usr/bin/env node

import { tratarErro } from '../CLI/main.js'
import { principal } from '../CLI/bsc.js'

principal().catch((erro) => tratarErro('bsc', erro))
