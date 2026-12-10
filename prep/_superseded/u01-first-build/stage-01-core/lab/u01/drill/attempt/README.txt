Your rebuild of the core goes here, laid out as you would hand it over:

  Main.java
  models/      Entry.java, Audit.java
  services/    Cache.java
  strategies/  your seam and your LRU rule

Start from nothing. Forty minutes. Then, from the stage root:

  bash lab/u01/drill/grade.sh

The grader compiles this folder with lab/oracle/ and runs the oracle. It needs
services.Cache (a constructor taking the capacity, get, put, size, audit) and
models.Audit (capacity, indexKeys, ruleKeysColdFirst). The rest is yours.
