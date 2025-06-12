CXX := g++
CXXFLAGS := -std=c++20 -Wall -Iinclude -Iutilities

SRC_DIR := src
LIB_DIR := utils
OBJ_DIR := build

TARGET := UTrello

# Gather all .cpp files in src and utilities
SRCS := $(wildcard $(SRC_DIR)/*.cpp) $(wildcard $(LIB_DIR)/*.cpp)

# Generate corresponding .o paths in the build directory
OBJS := $(patsubst %.cpp, $(OBJ_DIR)/%.o, $(notdir $(SRCS)))

# Prefix object file paths with their directory name
OBJ_PATHS := $(patsubst $(SRC_DIR)/%.cpp, $(OBJ_DIR)/$(SRC_DIR)/%.o, $(filter $(SRC_DIR)/%.cpp, $(SRCS))) \
             $(patsubst $(LIB_DIR)/%.cpp, $(OBJ_DIR)/$(LIB_DIR)/%.o, $(filter $(LIB_DIR)/%.cpp, $(SRCS)))

all: $(TARGET)

$(TARGET): $(OBJ_PATHS)
	$(CXX) $(OBJ_PATHS) -o $@

# Pattern rules for src and utilities
$(OBJ_DIR)/$(SRC_DIR)/%.o: $(SRC_DIR)/%.cpp
	@mkdir -p $(dir $@)
	$(CXX) $(CXXFLAGS) -c $< -o $@

$(OBJ_DIR)/$(LIB_DIR)/%.o: $(LIB_DIR)/%.cpp
	@mkdir -p $(dir $@)
	$(CXX) $(CXXFLAGS) -c $< -o $@

clean:
	rm -rf $(OBJ_DIR) $(TARGET)

run:
	@./$(TARGET) holidays.csv

test:
	@./$(TARGET) holidays.csv

.PHONY: all clean run test
