CXX := g++
CXXFLAGS := -std=c++20 -Wall -Iinclude

SRC_DIR := src
OBJ_DIR := build
INCLUDE_DIR := include

TARGET := UTrello

SRCS := $(wildcard $(SRC_DIR)/*.cpp)
OBJS := $(patsubst $(SRC_DIR)/%.cpp, $(OBJ_DIR)/%.o, $(SRCS))

all: $(TARGET)

$(TARGET): $(OBJS)
	$(CXX) $(OBJS) -o $@

$(OBJ_DIR)/%.o: $(SRC_DIR)/%.cpp
	@mkdir -p $(OBJ_DIR)
	$(CXX) $(CXXFLAGS) -c $< -o $@

clean:
	rm -rf $(OBJ_DIR) $(TARGET)

run:
	@./$(TARGET) holidays.csv

test:
	@./$(TARGET) holidays.csv < tests/8/8.in > out.txt

.PHONY: all clean run test
